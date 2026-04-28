"""
listing-archive — Kafka consumer.
Слушает listing.deleted и listing.approved, сохраняет снапшоты в MongoDB.
Это холодное хранилище: данные можно восстановить или использовать для аналитики.
"""
import asyncio
import json
import os
from datetime import datetime, timezone

from aiokafka import AIOKafkaConsumer
from motor.motor_asyncio import AsyncIOMotorClient

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
MONGO_URL = os.getenv("MONGO_URL", "mongodb://mongo:mongo@mongo:27017/?authSource=admin")
MONGO_DB = os.getenv("MONGO_DB", "listing_archive")

TOPICS = ["listing.deleted", "listing.approved", "listing.created"]


async def get_collection():
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[MONGO_DB]
    return db["listings"]


async def handle_message(topic: str, data: dict, collection):
    doc = {
        "event": topic,
        "listing_id": data.get("listing_id"),
        "user_id": data.get("user_id"),
        "category": data.get("category"),
        "payload": data,
        "archived_at": datetime.now(timezone.utc).isoformat(),
    }
    await collection.insert_one(doc)
    print(f"[archive] {topic} → MongoDB: listing_id={data.get('listing_id')}")


async def run():
    collection = await get_collection()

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
            print("[listing-archive] consumer started")
            break
        except Exception as e:
            print(f"[listing-archive] connect attempt {attempt + 1}: {e}")
            await asyncio.sleep(4)
    else:
        print("[listing-archive] could not connect to Kafka")
        return

    try:
        async for msg in consumer:
            try:
                await handle_message(msg.topic, msg.value, collection)
            except Exception as e:
                print(f"[listing-archive] error: {e}")
    finally:
        await consumer.stop()


if __name__ == "__main__":
    asyncio.run(run())
