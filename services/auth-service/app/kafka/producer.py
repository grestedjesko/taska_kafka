import asyncio
import json
import os

from aiokafka import AIOKafkaProducer

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")

_producer: AIOKafkaProducer | None = None


async def get_producer() -> AIOKafkaProducer:
    global _producer
    if _producer is None:
        _producer = AIOKafkaProducer(
            bootstrap_servers=KAFKA_BOOTSTRAP,
            value_serializer=lambda v: json.dumps(v, default=str).encode(),
        )
        for attempt in range(10):
            try:
                await _producer.start()
                print("[auth-kafka] Producer connected")
                return _producer
            except Exception as e:
                print(f"[auth-kafka] Producer connect attempt {attempt + 1} failed: {e}")
                await asyncio.sleep(3)
        raise RuntimeError("Could not connect to Kafka after 10 attempts")
    return _producer


async def publish(topic: str, data: dict):
    producer = await get_producer()
    await producer.send_and_wait(topic, data)


async def stop_producer():
    global _producer
    if _producer:
        await _producer.stop()
        _producer = None
