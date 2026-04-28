"""
Background task that runs every 60 s and deactivates expired promotions.
Publishes promotion.expired for each one so feed-service can rebuild its cache.
"""

import asyncio
from datetime import datetime, timezone

from sqlalchemy import select

from ..database import AsyncSessionLocal
from ..kafka.producer import publish
from ..models import Promotion


async def check_expired_promotions():
    while True:
        try:
            now = datetime.now(timezone.utc)
            async with AsyncSessionLocal() as db:
                result = await db.execute(
                    select(Promotion).where(
                        Promotion.is_active.is_(True),
                        Promotion.expires_at <= now,
                    )
                )
                expired = result.scalars().all()

                if expired:
                    for promo in expired:
                        promo.is_active = False
                    await db.commit()

                    for promo in expired:
                        await publish(
                            "promotion.expired",
                            {
                                "promotion_id": promo.id,
                                "listing_id": promo.listing_id,
                                "plan": promo.plan,
                            },
                        )
                    print(f"[expiry_worker] Deactivated {len(expired)} promotion(s)")

        except Exception as e:
            print(f"[expiry_worker] Error: {e}")

        await asyncio.sleep(60)
