import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..kafka.producer import publish
from ..models import ROLES, User
from ..otp import derive_password, generate_otp, send_otp_email, store_otp, verify_otp
from ..schemas import TokenResponse, UserAdminResponse, UserCreate, UserLogin, UserResponse, UserUpdate
from ..utils.security import (
    create_access_token,
    decode_token,
    hash_password,
    verify_password,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])
security = HTTPBearer()


async def require_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    try:
        payload = decode_token(credentials.credentials)
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


class SendOTPRequest(BaseModel):
    email: EmailStr


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    code: str
    role: str = "designer"


@router.post("/send-otp", status_code=200)
async def send_otp(data: SendOTPRequest):
    """Generate a 6-digit OTP, store it in Redis, send via email."""
    code = generate_otp()
    await store_otp(data.email, code)
    try:
        await send_otp_email(data.email, code)
    except Exception as exc:
        logger.error("Failed to send OTP email to %s: %s", data.email, exc)
        raise HTTPException(status_code=500, detail="Не удалось отправить письмо")

    import os
    is_dev = (
        not os.environ.get("SMTP_USER")
        or "your_email" in (os.environ.get("SMTP_USER") or "")
        or os.environ.get("DEV_MODE") == "true"
    )
    if is_dev:
        return {"ok": True, "dev_code": code}
    return {"ok": True}


@router.post("/verify-otp", response_model=TokenResponse)
async def verify_otp_and_login(data: VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    """Verify OTP, auto-register if needed, return JWT."""
    valid = await verify_otp(data.email, data.code)
    if not valid:
        raise HTTPException(status_code=400, detail="Неверный код или срок действия истёк")

    if data.role not in ROLES:
        data.role = "designer"

    password = derive_password(data.email)
    username = data.email.split("@")[0].replace(".", "_").replace("+", "_")[:30]

    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user:
        base = username
        suffix = 0
        while True:
            check = await db.execute(select(User).where(User.username == username))
            if not check.scalar_one_or_none():
                break
            suffix += 1
            username = f"{base}_{suffix}"

        user = User(
            email=data.email,
            username=username,
            hashed_password=hash_password(password),
            name=username,
            role=data.role,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        try:
            await publish("user.created", {
                "user_id":    user.id,
                "name":       user.name,
                "avatar_url": user.avatar_url,
            })
        except Exception as e:
            logger.warning("Could not publish user.created: %s", e)

    token = create_access_token(user.id, user.email, user.username, user.role)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(data: UserCreate, db: AsyncSession = Depends(get_db)):
    if data.role not in ROLES:
        raise HTTPException(status_code=400, detail=f"Role must be one of {ROLES}")

    result = await db.execute(
        select(User).where((User.email == data.email) | (User.username == data.username))
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email or username already taken")

    user = User(
        email=data.email,
        username=data.username,
        hashed_password=hash_password(data.password),
        name=data.name or data.username,
        role=data.role,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    try:
        await publish("user.created", {
            "user_id":    user.id,
            "name":       user.name,
            "avatar_url": user.avatar_url,
        })
    except Exception as e:
        logger.warning("Could not publish user.created: %s", e)

    token = create_access_token(user.id, user.email, user.username, user.role)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token(user.id, user.email, user.username, user.role)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
async def me(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = decode_token(credentials.credentials)
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return UserResponse.model_validate(user)


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user_public(user_id: int, db: AsyncSession = Depends(get_db)):
    """Публичный профиль — для отображения имени/аватара в объявлениях."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse.model_validate(user)


@router.put("/me", response_model=UserResponse)
async def update_profile(
    data: UserUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = decode_token(credentials.credentials)
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(user, field, value)

    await db.commit()
    await db.refresh(user)

    try:
        await publish("user.updated", {
            "user_id":    user.id,
            "name":       user.name,
            "avatar_url": user.avatar_url,
        })
    except Exception as e:
        logger.warning("Could not publish user.updated: %s", e)

    return UserResponse.model_validate(user)


# ── Admin endpoints ────────────────────────────────────────────────────────────

@router.get("/admin/users", response_model=List[UserAdminResponse])
async def admin_list_users(
    role: Optional[str] = Query(None),
    is_banned: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(User)
    if role:
        query = query.where(User.role == role)
    if is_banned is not None:
        query = query.where(User.is_banned == is_banned)
    if search:
        like = f"%{search}%"
        from sqlalchemy import or_
        query = query.where(
            or_(User.email.ilike(like), User.username.ilike(like), User.name.ilike(like))
        )
    query = query.order_by(User.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return [UserAdminResponse.model_validate(u) for u in result.scalars().all()]


@router.get("/admin/users/{user_id}", response_model=UserAdminResponse)
async def admin_get_user(
    user_id: int,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserAdminResponse.model_validate(user)


@router.patch("/admin/users/{user_id}/ban", response_model=UserAdminResponse)
async def admin_ban_user(
    user_id: int,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == "admin":
        raise HTTPException(status_code=400, detail="Cannot ban another admin")
    user.is_banned = True
    await db.commit()
    await db.refresh(user)
    return UserAdminResponse.model_validate(user)


@router.patch("/admin/users/{user_id}/unban", response_model=UserAdminResponse)
async def admin_unban_user(
    user_id: int,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_banned = False
    await db.commit()
    await db.refresh(user)
    return UserAdminResponse.model_validate(user)
