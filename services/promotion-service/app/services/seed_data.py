import os
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Promotion
from .promotion_logic import score_for_daily_budget


TEST_USER_ID = 1

TEST_PROMOTIONS = [
    {
        "listing_id": "promo-test-wb-tier-01",
        "category": "wb",
        "plan": "tier",
        "daily_budget_rub": 213,
        "duration_hours": 7 * 24,
        "price_paid": 1490,
        "active_for": timedelta(days=7),
        "impressions_today": 3,
    },
    {
        "listing_id": "promo-test-wb-boost1",
        "category": "wb",
        "plan": "boost",
        "daily_budget_rub": 150,
        "duration_hours": 24,
        "price_paid": 150,
        "active_for": timedelta(hours=24),
        "impressions_today": 1,
    },
    {
        "listing_id": "promo-test-ozon-tier",
        "category": "ozon",
        "plan": "tier",
        "daily_budget_rub": 285,
        "duration_hours": 14 * 24,
        "price_paid": 3990,
        "active_for": timedelta(days=14),
        "impressions_today": 5,
    },
]

EXPIRED_PROMOTION = {
    "listing_id": "promo-test-expired01",
    "category": "neuro",
    "plan": "tier",
    "daily_budget_rub": 213,
    "duration_hours": 7 * 24,
    "price_paid": 1490,
}


async def seed_test_promotions(db: AsyncSession) -> None:
    if os.getenv("SEED_TEST_DATA", "true").lower() not in {"1", "true", "yes"}:
        return

    now = datetime.now(timezone.utc)

    for item in TEST_PROMOTIONS:
        result = await db.execute(
            select(Promotion).where(
                Promotion.listing_id == item["listing_id"],
                Promotion.is_active.is_(True),
            ).order_by(Promotion.activated_at.desc())
        )
        promo = result.scalars().first()
        if not promo:
            promo = Promotion(
                listing_id=item["listing_id"],
                user_id=TEST_USER_ID,
                category=item["category"],
                plan=item["plan"],
                price_paid=item["price_paid"],
                daily_budget_rub=item["daily_budget_rub"],
                duration_hours=item["duration_hours"],
            )
            db.add(promo)

        promo.category = item["category"]
        promo.plan = item["plan"]
        promo.price_paid = item["price_paid"]
        promo.daily_budget_rub = item["daily_budget_rub"]
        promo.duration_hours = item["duration_hours"]
        promo.score = 0.0 if item["plan"] == "boost" else score_for_daily_budget(item["daily_budget_rub"])
        promo.impressions_today = item["impressions_today"]
        promo.is_active = True
        promo.activated_at = now - timedelta(hours=1)
        promo.expires_at = now + item["active_for"]

    result = await db.execute(
        select(Promotion)
        .where(Promotion.listing_id == EXPIRED_PROMOTION["listing_id"])
        .order_by(Promotion.activated_at.desc(), Promotion.id.desc())
    )
    expired = result.scalars().first()
    if not expired:
        expired = Promotion(
            listing_id=EXPIRED_PROMOTION["listing_id"],
            user_id=TEST_USER_ID,
        )
        db.add(expired)

    expired.category = EXPIRED_PROMOTION["category"]
    expired.plan = EXPIRED_PROMOTION["plan"]
    expired.price_paid = EXPIRED_PROMOTION["price_paid"]
    expired.daily_budget_rub = EXPIRED_PROMOTION["daily_budget_rub"]
    expired.duration_hours = EXPIRED_PROMOTION["duration_hours"]
    expired.score = score_for_daily_budget(EXPIRED_PROMOTION["daily_budget_rub"])
    expired.impressions_today = 0
    expired.is_active = False
    expired.activated_at = now - timedelta(days=8)
    expired.expires_at = now - timedelta(days=1)

    await db.commit()
