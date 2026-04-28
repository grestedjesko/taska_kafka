from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import delete, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..database import get_db
from ..kafka.producer import publish
from ..models import CATEGORIES, CATEGORY_LABELS, DesignerRating, Listing, PriceItem, UserProfile
from ..schemas import AuthorInfo, ListingCreate, ListingResponse, ListingUpdate
from shared.auth import get_current_user, get_optional_user, require_admin

router = APIRouter(prefix="/listings", tags=["listings"])


def _with_rating(
    listing: Listing,
    dr: Optional[DesignerRating],
    profile: Optional[UserProfile] = None,
) -> ListingResponse:
    resp = ListingResponse.model_validate(listing)
    if profile:
        resp.author_name = resp.author_name or profile.name
        resp.author_avatar_url = resp.author_avatar_url or profile.avatar_url
        if resp.user is None and (resp.author_name or resp.author_avatar_url):
            resp.user = AuthorInfo(
                name=resp.author_name,
                avatar_url=resp.author_avatar_url,
            )
    resp.rating = dr.rating if dr else None
    resp.reviews_count = dr.reviews_count if dr else 0
    return resp


def _joined_query(base_query):
    return (
        base_query
        .options(selectinload(Listing.price_items))
        .outerjoin(DesignerRating, Listing.user_id == DesignerRating.designer_id)
        .outerjoin(UserProfile, Listing.user_id == UserProfile.user_id)
        .add_columns(DesignerRating, UserProfile)
    )


# ── Categories ──────────────────────────────────────────────────────────────

@router.get("/categories")
async def get_categories():
    return [{"value": k, "label": v} for k, v in CATEGORY_LABELS.items()]


# ── CRUD ────────────────────────────────────────────────────────────────────

@router.post("/", response_model=ListingResponse, status_code=201)
async def create_listing(
    data: ListingCreate,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Category must be one of {CATEGORIES}")

    profile_row = await db.execute(
        select(UserProfile).where(UserProfile.user_id == user["id"])
    )
    profile = profile_row.scalar_one_or_none()

    author_name = profile.name if profile else user.get("username") or None
    author_avatar_url = profile.avatar_url if profile else None

    listing = Listing(
        title=data.title,
        description=data.description,
        category=data.category,
        base_price=data.base_price,
        images=data.images,
        tags=data.tags,
        deadline=data.deadline,
        contacts=data.contacts,
        status="pending_moderation",
        user_id=user["id"],
        author_name=author_name,
        author_avatar_url=author_avatar_url,
    )
    db.add(listing)
    await db.flush()
    for pos, item in enumerate(data.price_items):
        if item.label or item.value:
            db.add(PriceItem(listing_id=listing.id, position=pos, label=item.label, value=item.value))
    await db.commit()

    await publish(
        "listing.created",
        {
            "listing_id": listing.id,
            "title": listing.title,
            "description": listing.description,
            "category": listing.category,
            "user_id": listing.user_id,
            "base_price": listing.base_price,
            "images": listing.images or [],
            "contacts": listing.contacts or {},
        },
    )

    result = await db.execute(_joined_query(select(Listing).where(Listing.id == listing.id)))
    return _with_rating(*result.one())


@router.get("/", response_model=List[ListingResponse])
async def list_listings(
    status: Optional[str] = None,
    category: Optional[str] = None,
    price_min: Optional[int] = Query(None),
    price_max: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    sort: Optional[str] = Query(
        None,
        description="Sort order: 'created_at' (default, newest first) or 'responses' (most-responded first).",
    ),
    limit: int = Query(20, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = select(Listing)
    if status:
        query = query.where(Listing.status == status)
    if category:
        query = query.where(Listing.category == category)
    if price_min is not None:
        query = query.where(Listing.base_price >= price_min)
    if price_max is not None:
        query = query.where(Listing.base_price <= price_max)
    if search:
        term = f"%{search}%"
        query = query.where(or_(Listing.title.ilike(term), Listing.description.ilike(term)))

    if sort == "responses":
        order = [Listing.responses.desc(), Listing.created_at.desc()]
    else:
        order = [Listing.created_at.desc()]

    query = _joined_query(query).order_by(*order).limit(limit).offset(offset)

    result = await db.execute(query)
    return [_with_rating(l, dr, profile) for l, dr, profile in result.all()]


@router.get("/my", response_model=List[ListingResponse])
async def my_listings(
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = _joined_query(
        select(Listing).where(Listing.user_id == user["id"])
    ).order_by(Listing.created_at.desc())
    result = await db.execute(query)
    return [_with_rating(l, dr, profile) for l, dr, profile in result.all()]


@router.get("/{listing_id}", response_model=ListingResponse)
async def get_listing(
    listing_id: str,
    db: AsyncSession = Depends(get_db),
    user: Optional[dict] = Depends(get_optional_user),
):
    result = await db.execute(
        _joined_query(select(Listing).where(Listing.id == listing_id))
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Listing not found")

    listing, dr, profile = row

    if listing.status == "rejected":
        is_owner = user and user["id"] == listing.user_id
        is_admin = user and user.get("role") == "admin"
        if not (is_owner or is_admin):
            raise HTTPException(status_code=403, detail="Access denied")

    return _with_rating(listing, dr, profile)


@router.put("/{listing_id}", response_model=ListingResponse)
async def update_listing(
    listing_id: str,
    data: ListingUpdate,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Listing).where(Listing.id == listing_id, Listing.user_id == user["id"])
    )
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    update_data = data.model_dump(exclude_unset=True)
    new_price_items = update_data.pop("price_items", None)

    for field, value in update_data.items():
        setattr(listing, field, value)

    if new_price_items is not None:
        await db.execute(delete(PriceItem).where(PriceItem.listing_id == listing_id))
        for pos, item in enumerate(new_price_items):
            if item.get("label") or item.get("value"):
                db.add(PriceItem(listing_id=listing.id, position=pos, label=item.get("label", ""), value=item.get("value", "")))

    await db.commit()
    result = await db.execute(_joined_query(select(Listing).where(Listing.id == listing_id)))
    return _with_rating(*result.one())


@router.delete("/{listing_id}", status_code=204)
async def delete_listing(
    listing_id: str,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Listing).where(Listing.id == listing_id, Listing.user_id == user["id"])
    )
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    # Публикуем событие — moderation/feed/archive подхватят
    await publish("listing.deleted", {"listing_id": listing.id, "user_id": listing.user_id})

    await db.delete(listing)
    await db.commit()


# ── Archive / Publish (owner actions) ────────────────────────────────────────

@router.patch("/{listing_id}/archive", response_model=ListingResponse)
async def set_archive_status(
    listing_id: str,
    action: str,  # "archive" | "publish"
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Владелец может:
      - action=archive  → перевести объявление в archived
      - action=publish  → вернуть из archived/draft/rejected в pending_moderation
    """
    result = await db.execute(
        select(Listing).where(Listing.id == listing_id, Listing.user_id == user["id"])
    )
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    if action == "archive":
        listing.status = "archived"
        await publish("listing.archived", {"listing_id": listing.id, "user_id": listing.user_id})
    elif action == "publish":
        listing.status = "pending_moderation"
        listing.moderation_details = None
        await publish("listing.created", {
            "listing_id": listing.id,
            "title": listing.title,
            "description": listing.description,
            "category": listing.category,
            "user_id": listing.user_id,
            "base_price": listing.base_price,
            "images": listing.images or [],
            "contacts": listing.contacts or {},
        })
    else:
        raise HTTPException(status_code=400, detail="action must be 'archive' or 'publish'")

    await db.commit()
    result = await db.execute(_joined_query(select(Listing).where(Listing.id == listing_id)))
    return _with_rating(*result.one())


# ── View / respond counters ──────────────────────────────────────────────────

@router.post("/{listing_id}/respond", status_code=204)
async def increment_response(listing_id: str, db: AsyncSession = Depends(get_db)):
    """Вызывается фронтом при клике на кнопку контакта."""
    result = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    listing.responses = (listing.responses or 0) + 1
    await db.commit()

    await publish("listing.responded", {"listing_id": listing.id, "responses": listing.responses})


@router.post("/{listing_id}/view", status_code=204)
async def increment_view(listing_id: str, db: AsyncSession = Depends(get_db)):
    """Вызывается фронтом при открытии страницы объявления."""
    result = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    listing.views = (listing.views or 0) + 1
    await db.commit()

    # EDA: уведомляем feed-service об изменении метрики
    await publish("listing.viewed", {"listing_id": listing.id, "views": listing.views})


# ── Admin endpoints ────────────────────────────────────────────────────────────

@router.get("/admin/all", response_model=List[ListingResponse])
async def admin_list_all(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(Listing)
    if status:
        query = query.where(Listing.status == status)
    if category:
        query = query.where(Listing.category == category)
    if user_id:
        query = query.where(Listing.user_id == user_id)
    query = _joined_query(query).order_by(Listing.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return [_with_rating(l, dr, profile) for l, dr, profile in result.all()]


@router.patch("/admin/{listing_id}/approve", response_model=ListingResponse)
async def admin_approve_listing(
    listing_id: str,
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    listing.status = "active"
    listing.moderation_details = None
    await db.commit()

    await publish("listing.approved", {
        "listing_id": listing.id,
        "category": listing.category,
        "user_id": listing.user_id,
    })
    result = await db.execute(_joined_query(select(Listing).where(Listing.id == listing_id)))
    return _with_rating(*result.one())


@router.patch("/admin/{listing_id}/reject", response_model=ListingResponse)
async def admin_reject_listing(
    listing_id: str,
    reason: Optional[str] = Query(None),
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    listing.status = "rejected"
    listing.moderation_details = {"reason": reason} if reason else None
    await db.commit()

    await publish("listing.rejected", {
        "listing_id": listing.id,
        "user_id": listing.user_id,
        "reason": reason or "",
    })
    result = await db.execute(_joined_query(select(Listing).where(Listing.id == listing_id)))
    return _with_rating(*result.one())


@router.delete("/admin/{listing_id}", status_code=204)
async def admin_delete_listing(
    listing_id: str,
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Listing).where(Listing.id == listing_id))
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    await publish("listing.deleted", {"listing_id": listing.id, "user_id": listing.user_id})
    await db.delete(listing)
    await db.commit()
