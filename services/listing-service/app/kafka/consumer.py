"""
Kafka consumer listing-service:
  - review.created             → обновляет rating/reviews_count на всех объявлениях дизайнера
  - listing.moderation.result  → обновляет статус объявления, публикует listing.approved/rejected
  - user.created               → создаёт локальный UserProfile (read-model)
  - user.updated               → обновляет UserProfile + author snapshot во всех объявлениях
"""
import asyncio
import json
import logging
import os

from aiokafka import AIOKafkaConsumer
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert

from ..database import AsyncSessionLocal
from ..kafka.producer import publish
from ..models import DesignerRating, Listing, UserProfile

logger = logging.getLogger(__name__)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
TOPICS = ["review.created", "listing.moderation.result", "user.created", "user.updated"]


async def handle_review_created(data: dict):
    designer_id = data.get("designer_id")
    new_rating = data.get("new_rating")
    reviews_count = data.get("reviews_count")

    if not designer_id or new_rating is None:
        return

    async with AsyncSessionLocal() as db:
        await db.execute(
            pg_insert(DesignerRating)
            .values(
                designer_id=int(designer_id),
                rating=float(new_rating),
                reviews_count=int(reviews_count or 0),
            )
            .on_conflict_do_update(
                index_elements=["designer_id"],
                set_={"rating": float(new_rating), "reviews_count": int(reviews_count or 0)},
            )
        )
        await db.commit()
    logger.info("designer %s rating → %s", designer_id, new_rating)


async def handle_moderation_result(data: dict):
    listing_id = data.get("listing_id")
    decision = data.get("decision")
    reason = data.get("reason", "")
    errors = data.get("errors") or {}

    if not listing_id or not decision:
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Listing).where(Listing.id == listing_id))
        listing = result.scalar_one_or_none()
        if not listing:
            logger.warning("listing %s not found", listing_id)
            return

        if decision == "approved":
            listing.status = "active"
            listing.moderation_details = None
        elif decision == "rejected":
            listing.status = "rejected"
            listing.moderation_details = errors if errors else None
        # manual_review: статус остаётся pending_moderation, ждёт ручного решения

        await db.commit()

    if decision == "approved":
        await publish("listing.approved", {
            "listing_id": listing_id,
            "category": listing.category,
            "user_id": listing.user_id,
        })
    elif decision == "rejected":
        await publish("listing.rejected", {
            "listing_id": listing_id,
            "user_id": listing.user_id,
            "reason": reason,
        })

    logger.info("listing %s → %s", listing_id, decision)


async def _upsert_user_profile(user_id: int, name: str | None, avatar_url: str | None):
    """
    1. Upsert local UserProfile read-model.
    2. Sync author snapshot on all listings of this user.
    """
    from sqlalchemy import update

    async with AsyncSessionLocal() as db:
        await db.execute(
            pg_insert(UserProfile)
            .values(user_id=user_id, name=name, avatar_url=avatar_url)
            .on_conflict_do_update(
                index_elements=["user_id"],
                set_={"name": name, "avatar_url": avatar_url, "updated_at": func.now()},
            )
        )
        await db.execute(
            update(Listing)
            .where(Listing.user_id == user_id)
            .values(author_name=name, author_avatar_url=avatar_url)
        )
        await db.commit()


async def handle_user_created(data: dict):
    user_id = data.get("user_id")
    if not user_id:
        return
    await _upsert_user_profile(int(user_id), data.get("name"), data.get("avatar_url"))
    logger.info("UserProfile created for user %s", user_id)


async def handle_user_updated(data: dict):
    user_id = data.get("user_id")
    if not user_id:
        return
    await _upsert_user_profile(int(user_id), data.get("name"), data.get("avatar_url"))
    logger.info("UserProfile updated for user %s: name=%r", user_id, data.get("name"))


HANDLERS = {
    "review.created": handle_review_created,
    "listing.moderation.result": handle_moderation_result,
    "user.created": handle_user_created,
    "user.updated": handle_user_updated,
}


async def run_consumer():
    consumer = AIOKafkaConsumer(
        *TOPICS,
        bootstrap_servers=KAFKA_BOOTSTRAP,
        group_id="listing-service-group",
        value_deserializer=lambda v: json.loads(v.decode()),
        auto_offset_reset="earliest",
    )

    for attempt in range(15):
        try:
            await consumer.start()
            logger.info("consumer started")
            break
        except Exception as e:
            logger.warning("connect attempt %d failed: %s", attempt + 1, e)
            await asyncio.sleep(4)
    else:
        logger.error("could not connect to Kafka, giving up")
        return

    try:
        async for msg in consumer:
            handler = HANDLERS.get(msg.topic)
            if handler:
                try:
                    await handler(msg.value)
                except Exception as e:
                    logger.error("error handling %s: %s", msg.topic, e)
    finally:
        await consumer.stop()
