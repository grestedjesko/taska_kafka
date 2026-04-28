import asyncio
import json
import logging
import os

from aiokafka import AIOKafkaConsumer

from ..services.feed_builder import invalidate_feed

logger = logging.getLogger(__name__)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")

WATCHED_TOPICS = (
    "listing.approved",
    "listing.rejected",
    "listing.archived",
    "listing.deleted",
    "promotion.activated",
    "promotion.expired",
    "promotion.deactivated",
    "user.updated",
    "feed.rebuild_requested",
)


async def consume():
    while True:
        consumer = AIOKafkaConsumer(
            *WATCHED_TOPICS,
            bootstrap_servers=KAFKA_BOOTSTRAP,
            group_id="feed-service",
            value_deserializer=lambda v: json.loads(v.decode()),
            auto_offset_reset="latest",
        )
        try:
            await consumer.start()
            logger.info("consumer started")
            async for msg in consumer:
                try:
                    logger.info("received %s", msg.topic)
                    await invalidate_feed()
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
