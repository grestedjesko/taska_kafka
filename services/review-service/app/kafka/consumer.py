import asyncio
import json
import logging
import os

from aiokafka import AIOKafkaConsumer
from sqlalchemy import func, select

from ..database import AsyncSessionLocal
from ..models import Review
from .producer import publish

logger = logging.getLogger(__name__)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
TOPICS = ["review.moderation.result"]


async def _calc_rating(designer_id: int, db):
    result = await db.execute(
        select(
            func.avg(Review.rating).label("avg"),
            func.count(Review.id).label("cnt"),
        ).where(Review.designer_id == designer_id, Review.status == "active")
    )
    row = result.one()
    return round(float(row.avg or 0), 2), int(row.cnt or 0)


async def handle_moderation_result(data: dict):
    review_id = data.get("review_id")
    decision = data.get("decision")
    errors = data.get("errors") or {}

    if not review_id or not decision:
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Review).where(Review.id == review_id))
        review = result.scalar_one_or_none()
        if not review:
            logger.warning("review %s not found", review_id)
            return

        if decision == "approved":
            review.status = "active"
            review.moderation_details = None
        elif decision == "rejected":
            review.status = "rejected"
            review.moderation_details = errors if errors else None
        # manual_review: статус остаётся pending_moderation

        await db.commit()

        if review.status == "active":
            avg_rating, reviews_count = await _calc_rating(review.designer_id, db)
            await publish("review.created", {
                "review_id": review.id,
                "designer_id": review.designer_id,
                "author_id": review.author_id,
                "rating": review.rating,
                "new_rating": avg_rating,
                "reviews_count": reviews_count,
            })

    logger.info("review %s → %s", review_id, decision)


HANDLERS = {
    "review.moderation.result": handle_moderation_result,
}


async def run_consumer():
    while True:
        consumer = AIOKafkaConsumer(
            *TOPICS,
            bootstrap_servers=KAFKA_BOOTSTRAP,
            group_id="review-service-group",
            value_deserializer=lambda v: json.loads(v.decode()),
            auto_offset_reset="earliest",
        )
        try:
            await consumer.start()
            logger.info("consumer started")
            async for msg in consumer:
                handler = HANDLERS.get(msg.topic)
                if handler:
                    try:
                        await handler(msg.value)
                    except Exception as e:
                        logger.error("error handling %s: %s", msg.topic, e)
        except Exception as e:
            logger.error("consumer error, retrying in 5s: %s", e)
        finally:
            try:
                await consumer.stop()
            except Exception:
                pass
        await asyncio.sleep(5)
