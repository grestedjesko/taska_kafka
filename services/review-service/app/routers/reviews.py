from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..kafka.producer import publish
from ..models import Review, REVIEW_TAGS
from ..schemas import DesignerRatingSummary, ReviewCreate, ReviewResponse
from shared.auth import get_current_user, require_admin

router = APIRouter(prefix="/reviews", tags=["reviews"])


# ── Создать отзыв ─────────────────────────────────────────────────────────────

@router.post("/", response_model=ReviewResponse, status_code=201)
async def create_review(
    data: ReviewCreate,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.designer_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot review yourself")

    if data.tag and data.tag not in REVIEW_TAGS:
        raise HTTPException(status_code=400, detail=f"Tag must be one of {REVIEW_TAGS}")

    # Проверяем уникальность
    existing = await db.execute(
        select(Review).where(
            Review.author_id == user["id"],
            Review.designer_id == data.designer_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="You have already reviewed this designer")

    review = Review(
        designer_id=data.designer_id,
        author_id=user["id"],
        listing_id=data.listing_id,
        rating=data.rating,
        text=data.text,
        tag=data.tag,
        status="pending_moderation",
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)

    # Отправляем на модерацию — moderation-service проверит и вызовет PATCH /reviews/{id}/status
    await publish("review.submitted", {
        "review_id": review.id,
        "designer_id": data.designer_id,
        "author_id": user["id"],
        "rating": data.rating,
        "text": data.text,
        "tag": data.tag or "",
    })

    return ReviewResponse.model_validate(review)


# ── Список отзывов дизайнера ──────────────────────────────────────────────────

@router.get("/", response_model=List[ReviewResponse])
async def list_reviews(
    designer_id: int,
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """Возвращает только одобренные отзывы (status=active)."""
    result = await db.execute(
        select(Review)
        .where(Review.designer_id == designer_id, Review.status == "active")
        .order_by(Review.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return [ReviewResponse.model_validate(r) for r in result.scalars().all()]


# ── Рейтинг дизайнера ─────────────────────────────────────────────────────────

@router.get("/rating/{designer_id}", response_model=DesignerRatingSummary)
async def get_rating(designer_id: int, db: AsyncSession = Depends(get_db)):
    return await _calc_rating(designer_id, db)


# ── Теги для UI ───────────────────────────────────────────────────────────────

@router.get("/tags")
async def get_tags():
    return {"tags": list(REVIEW_TAGS)}


# ── Admin endpoints ───────────────────────────────────────────────────────────

@router.get("/admin/all", response_model=List[ReviewResponse])
async def admin_list_all(
    status: Optional[str] = Query(None),
    designer_id: Optional[int] = Query(None),
    author_id: Optional[int] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Все отзывы для админ-панели."""
    query = select(Review)
    if status:
        query = query.where(Review.status == status)
    if designer_id:
        query = query.where(Review.designer_id == designer_id)
    if author_id:
        query = query.where(Review.author_id == author_id)
    query = query.order_by(Review.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return [ReviewResponse.model_validate(r) for r in result.scalars().all()]


@router.patch("/admin/{review_id}/approve", response_model=ReviewResponse)
async def admin_approve_review(
    review_id: int,
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    review.status = "active"
    review.moderation_details = None
    await db.commit()
    await db.refresh(review)

    summary = await _calc_rating(review.designer_id, db)
    await publish("review.created", {
        "review_id": review.id,
        "designer_id": review.designer_id,
        "author_id": review.author_id,
        "rating": review.rating,
        "new_rating": summary.average_rating,
        "reviews_count": summary.reviews_count,
    })
    return ReviewResponse.model_validate(review)


@router.patch("/admin/{review_id}/reject", response_model=ReviewResponse)
async def admin_reject_review(
    review_id: int,
    reason: Optional[str] = Query(None),
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    review.status = "rejected"
    review.moderation_details = {"reason": reason} if reason else None
    await db.commit()
    await db.refresh(review)
    return ReviewResponse.model_validate(review)


@router.delete("/admin/{review_id}", status_code=204)
async def admin_delete_review(
    review_id: int,
    _admin: dict = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Review).where(Review.id == review_id))
    review = result.scalar_one_or_none()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    await db.delete(review)
    await db.commit()


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _calc_rating(designer_id: int, db: AsyncSession) -> DesignerRatingSummary:
    """Считает рейтинг только по одобренным отзывам."""
    result = await db.execute(
        select(
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("cnt"),
        ).where(Review.designer_id == designer_id, Review.status == "active")
    )
    row = result.one()
    return DesignerRatingSummary(
        designer_id=designer_id,
        average_rating=round(float(row.avg or 0), 2),
        reviews_count=row.cnt or 0,
    )
