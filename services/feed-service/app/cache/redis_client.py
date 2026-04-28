import os
from typing import AsyncIterator

import redis.asyncio as aioredis

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")

FEED_KEY = "feed:main"

FEED_TTL = 300 

_redis: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(REDIS_URL, decode_responses=True)
    return _redis


def feed_key(device: str, category: str) -> str:
    """Canonical Redis key for a feed variant, e.g. 'feed:desktop:wb'."""
    return f"feed:{device}:{category}"


async def invalidate_all_feeds() -> None:
    """Delete every feed:* key so all variants are rebuilt on next request."""
    try:
        r = await get_redis()
        cursor = 0
        while True:
            cursor, keys = await r.scan(cursor, match="feed:*", count=100)
            if keys:
                await r.delete(*keys)
            if cursor == 0:
                break
        print("[feed] All feed caches invalidated")
    except Exception as e:
        print(f"[feed] Cache invalidation failed: {e}")
