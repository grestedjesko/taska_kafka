"""
listing-archive — микросервис холодного хранилища.

Подписывается на Kafka топики:
  - listing.deleted  → архивирует объявление в MongoDB (коллекция archived_listings)
  - listing.approved → обновляет статус в архиве (если был черновик)

Зачем MongoDB (NoSQL):
  - Удалённые объявления нужно хранить для аналитики и поддержки, но не в hot storage.
  - Schemaless: структура объявления может меняться, MongoDB не требует миграций.
  - Документная модель идеальна для JSON-rich данных (images[], priceItems[], contacts{}).
"""
import asyncio
import json
import os
from datetime import datetime, timezone

from aiokafka import AIOKafkaConsumer
from motor.motor_asyncio import AsyncIOMotorClient

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
MONGO_URL = os.getenv("MONGO_URL", "mongodb://mongo:mongo@mongo:27017")
MONGO_DB = os.getenv("MONGO_DB", "listing_archive")

TOPICS = ["listing.deleted", "listing.created", "listing.archived"]


async def get_mongo_collection():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[MONGO_DB]
    return db["archived_listings"], client


async def handle_listing_deleted(collection, data: dict):
    """Архивируем объявление при удалении."""
    doc = {
        **data,
        "archived_at": datetime.now(timezone.utc).isoformat(),
        "archive_reason": "deleted_by_user",
    }
    await collection.update_one(
        {"listing_id": data["listing_id"]},
        {"$set": doc},
        upsert=True,
    )
    print(f"[archive] listing {data['listing_id']} archived to MongoDB")


async def handle_listing_created(collection, data: dict):
    """Создаём черновую запись в архиве — для истории."""
    doc = {
        "listing_id": data["listing_id"],
        "title": data.get("title"),
        "category": data.get("category"),
        "user_id": data.get("user_id"),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "archive_reason": "history_log",
    }
    await collection.update_one(
        {"listing_id": data["listing_id"]},
        {"$setOnInsert": doc},
        upsert=True,
    )


async def handle_listing_archived(collection, data: dict):
    doc = {
        **data,
        "archived_at": datetime.now(timezone.utc).isoformat(),
        "archive_reason": "archived_by_owner",
    }
    await collection.update_one(
        {"listing_id": data["listing_id"]},
        {"$set": doc},
        upsert=True,
    )
    print(f"[archive] listing {data['listing_id']} archived (owner action)")


HANDLERS = {
    "listing.deleted": handle_listing_deleted,
    "listing.created": handle_listing_created,
    "listing.archived": handle_listing_archived,
}


async def run():
    collection, mongo_client = await get_mongo_collection()
    print("[archive] MongoDB connected")

    consumer = AIOKafkaConsumer(
        *TOPICS,
        bootstrap_servers=KAFKA_BOOTSTRAP,
        group_id="listing-archive-group",
        value_deserializer=lambda v: json.loads(v.decode()),
        auto_offset_reset="earliest",
    )

    for attempt in range(15):
        try:
            await consumer.start()
            print("[archive] Kafka consumer started")
            break
        except Exception as e:
            print(f"[archive] Kafka connect attempt {attempt + 1} failed: {e}")
            await asyncio.sleep(4)
    else:
        print("[archive] Could not connect to Kafka, exiting")
        mongo_client.close()
        return

    try:
        async for msg in consumer:
            handler = HANDLERS.get(msg.topic)
            if handler:
                try:
                    await handler(collection, msg.value)
                except Exception as e:
                    print(f"[archive] Error handling {msg.topic}: {e}")
    finally:
        await consumer.stop()
        mongo_client.close()


if __name__ == "__main__":
    asyncio.run(run())
