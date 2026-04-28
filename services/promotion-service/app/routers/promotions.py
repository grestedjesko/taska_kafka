import os
from datetime import date, datetime, timezone
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..kafka.producer import publish
from ..models import Promotion
from ..schemas import BatchImpressionRequest, BuyPromotionRequest, PresetInfo, PromotionResponse
from ..services.promotion_logic import (
    BOOST_PLAN,
    TIER_PRESETS,
    expires_at,
    forecast_views,
    score_for_daily_budget,
    validate_tier_params,
)
from shared.auth import get_current_user

router = APIRouter(prefix="/promotions", tags=["promotions"])
LISTING_SERVICE_URL = os.getenv("LISTING_SERVICE_URL", "http://listing-service:8000")


async def _get_owned_listing(listing_id: str, request: Request, user: dict) -> dict:
    auth_header = request.headers.get("authorization")
    headers = {"Authorization": auth_header} if auth_header else {}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                f"{LISTING_SERVICE_URL}/listings/{listing_id}",
                headers=headers,
            )
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Listing service unavailable")

    if resp.status_code == 404:
        raise HTTPException(status_code=404, detail="Listing not found")
    if resp.status_code in (401, 403):
        raise HTTPException(status_code=403, detail="Access denied")
    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail="Listing service error")

    listing = resp.json()
    if listing.get("user_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Only listing owner can buy promotion")
    return listing


async def _get_active_listing_promotion(listing_id: str, db: AsyncSession) -> Promotion | None:
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Promotion)
        .where(
            Promotion.listing_id == listing_id,
            Promotion.is_active.is_(True),
            Promotion.expires_at > now,
        )
        .order_by(Promotion.activated_at.desc())
    )
    return result.scalars().first()


async def _do_activate(promo: Promotion, db: AsyncSession) -> Promotion:
    """Set is_active=True, compute expires_at, and publish event."""
    now = datetime.now(timezone.utc)
    promo.is_active = True
    promo.activated_at = now
    promo.expires_at = expires_at(promo.duration_hours)

    await db.commit()
    await db.refresh(promo)

    await publish(
        "promotion.activated",
        {
            "promotion_id": promo.id,
            "listing_id": promo.listing_id,
            "category": promo.category,
            "plan": promo.plan,
            "score": promo.score,
            "activated_at": promo.activated_at.isoformat(),
            "expires_at": promo.expires_at.isoformat(),
        },
    )
    return promo


@router.post("/buy", response_model=PromotionResponse, status_code=201)
async def buy_promotion(
    data: BuyPromotionRequest,
    request: Request,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Purchase a promotion and immediately activate it.

    plan="boost"  → 150 ₽, 24 h, boost slot
    plan="tier"   → daily_budget_rub × duration_days, tier slot with weighted rotation
    """
    if data.plan == "boost":
        price_paid = BOOST_PLAN["price"]
        duration_hours = BOOST_PLAN["duration_h"]
        daily_budget_rub = BOOST_PLAN["daily_budget_rub"]
        score = 0.0

    elif data.plan == "tier":
        try:
            validate_tier_params(data.daily_budget_rub, data.duration_days)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

        price_paid = data.daily_budget_rub * data.duration_days
        duration_hours = data.duration_days * 24
        daily_budget_rub = data.daily_budget_rub
        score = score_for_daily_budget(data.daily_budget_rub)

    else:
        raise HTTPException(status_code=400, detail="plan must be 'boost' or 'tier'")

    listing = await _get_owned_listing(data.listing_id, request, user)
    active_promo = await _get_active_listing_promotion(data.listing_id, db)
    if active_promo:
        raise HTTPException(
            status_code=400,
            detail="Listing already has active promotion",
        )

    promo = Promotion(
        listing_id=data.listing_id,
        user_id=user["id"],
        category=listing["category"],
        plan=data.plan,
        price_paid=price_paid,
        daily_budget_rub=daily_budget_rub,
        duration_hours=duration_hours,
        score=score,
        impressions_today=0,
        is_active=False,
    )
    db.add(promo)
    await db.commit()
    await db.refresh(promo)

    await publish(
        "promotion.purchased",
        {
            "promotion_id": promo.id,
            "listing_id": promo.listing_id,
            "user_id": promo.user_id,
            "plan": promo.plan,
            "price_paid": promo.price_paid,
            "category": promo.category,
        },
    )

    return PromotionResponse.model_validate(await _do_activate(promo, db))


@router.post("/{promotion_id}/activate", response_model=PromotionResponse)
async def activate_promotion(
    promotion_id: int,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Manually activate a purchased-but-not-yet-active promotion."""
    result = await db.execute(
        select(Promotion).where(
            Promotion.id == promotion_id,
            Promotion.user_id == user["id"],
        )
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(status_code=404, detail="Promotion not found")
    if promo.is_active:
        raise HTTPException(status_code=400, detail="Promotion is already active")
    active_promo = await _get_active_listing_promotion(promo.listing_id, db)
    if active_promo:
        raise HTTPException(
            status_code=400,
            detail="Listing already has active promotion",
        )

    return PromotionResponse.model_validate(await _do_activate(promo, db))


@router.post("/{promotion_id}/deactivate", response_model=PromotionResponse)
async def deactivate_promotion(
    promotion_id: int,
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Manually deactivate an active promotion early."""
    result = await db.execute(
        select(Promotion).where(
            Promotion.id == promotion_id,
            Promotion.user_id == user["id"],
        )
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(status_code=404, detail="Promotion not found")

    promo.is_active = False
    await db.commit()
    await db.refresh(promo)

    await publish(
        "promotion.deactivated",
        {"promotion_id": promo.id, "listing_id": promo.listing_id, "category": promo.category},
    )
    return PromotionResponse.model_validate(promo)


@router.get("/active", response_model=List[PromotionResponse])
async def get_active_promotions(
    category: Optional[str] = Query(None, description="Filter by category; omit for all"),
    db: AsyncSession = Depends(get_db),
):
    """
    Internal endpoint consumed by feed-service.
    Returns all currently active, non-expired promotions.
    """
    now = datetime.now(timezone.utc)
    query = select(Promotion).where(
        Promotion.is_active.is_(True),
        Promotion.expires_at > now,
    )
    if category and category != "main":
        query = query.filter(Promotion.category == category)

    query = query.order_by(Promotion.plan, Promotion.score.desc())
    result = await db.execute(query)
    return [PromotionResponse.model_validate(p) for p in result.scalars().all()]


@router.post("/impressions", status_code=204, include_in_schema=False)
async def batch_increment_impressions(
    data: BatchImpressionRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Internal endpoint called by feed-service after each feed rebuild.
    Increments impressions_today for each tier promo that landed in a slot.
    Resets the counter daily.
    """
    if not data.ids:
        return

    today = date.today()
    result = await db.execute(
        select(Promotion).where(Promotion.id.in_(data.ids))
    )
    promos = result.scalars().all()

    for promo in promos:
        if promo.impressions_reset_date != today:
            promo.impressions_today = 0
            promo.impressions_reset_date = today
        promo.impressions_today += 1

    await db.commit()


@router.get("/listing/{listing_id}", response_model=List[PromotionResponse])
async def get_promotions_for_listing(
    listing_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion)
        .where(Promotion.listing_id == listing_id)
        .order_by(Promotion.purchased_at.desc())
    )
    return [PromotionResponse.model_validate(p) for p in result.scalars().all()]


@router.get("/plans", response_model=List[PresetInfo])
async def list_plans():
    """
    Returns UI-ready preset cards:
      1. Boost  (flat 150 ₽, 24 h)
      2. Продвижение  (213 ₽/day × 7 days = 1 490 ₽)
      3. Максимум     (285 ₽/day × 14 days = 3 990 ₽)

    The custom "Настройка" tab computes its own forecast client-side using CPV_MIN/MAX = 5/20.
    """
    boost = BOOST_PLAN
    plans = [
        PresetInfo(
            plan="boost",
            label="Буст",
            price=boost["price"],
            daily_budget_rub=boost["daily_budget_rub"],
            duration_days=1,
            duration_h=boost["duration_h"],
            slot_type=boost["slot_type"],
            description=boost["description"],
            forecast=boost["forecast"],
            popular=False,
        ),
    ]
    for preset in TIER_PRESETS:
        plans.append(
            PresetInfo(
                plan=preset["plan"],
                label=preset["label"],
                price=preset["price"],
                daily_budget_rub=preset["daily_budget_rub"],
                duration_days=preset["duration_days"],
                duration_h=preset["duration_h"],
                slot_type=preset["slot_type"],
                description=preset["description"],
                forecast=preset["forecast"],
                popular=preset.get("popular", False),
            )
        )
    return plans
