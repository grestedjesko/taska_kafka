import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from sqlalchemy import select, text

from .database import AsyncSessionLocal, engine, init_db
from .kafka.consumer import run_consumer
from .kafka.producer import publish, stop_producer
from .models import Listing
from .routers import listings, upload
from .services.seed_data import seed_test_listings

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)


async def auto_archive_loop():
    """Каждый час архивирует активные объявления старше 7 дней."""
    while True:
        await asyncio.sleep(3600)
        try:
            cutoff = datetime.now(timezone.utc) - timedelta(days=7)
            async with AsyncSessionLocal() as db:
                result = await db.execute(
                    select(Listing).where(
                        Listing.status == "active",
                        Listing.created_at < cutoff,
                    )
                )
                expired = result.scalars().all()
                for listing in expired:
                    listing.status = "archived"
                    await publish(
                        "listing.archived",
                        {"listing_id": listing.id, "user_id": listing.user_id},
                    )
                if expired:
                    await db.commit()
                    logger.info("Auto-archived %d listings", len(expired))
        except Exception as exc:
            logger.error("auto_archive_loop error: %s", exc)


async def migrate_schema():
    import json as _json
    async with engine.begin() as conn:
        # base_price: varchar → integer
        result = await conn.execute(text("""
            SELECT data_type FROM information_schema.columns
            WHERE table_name='listings' AND column_name='base_price'
        """))
        row = result.fetchone()
        if row and row[0] in ('character varying', 'text'):
            await conn.execute(text("""
                DO $$
                BEGIN
                    ALTER TABLE listings ADD COLUMN IF NOT EXISTS base_price_new INTEGER;
                    UPDATE listings
                    SET base_price_new = NULLIF(regexp_replace(COALESCE(base_price, ''), '[^0-9]', '', 'g'), '')::INTEGER
                    WHERE base_price IS NOT NULL;
                    ALTER TABLE listings DROP COLUMN base_price;
                    ALTER TABLE listings RENAME COLUMN base_price_new TO base_price;
                END $$;
            """))

        # price_items JSON → separate table
        result = await conn.execute(text("""
            SELECT 1 FROM information_schema.columns
            WHERE table_name='listings' AND column_name='price_items'
        """))
        if result.fetchone():
            rows = await conn.execute(text(
                "SELECT id, price_items FROM listings WHERE price_items IS NOT NULL"
            ))
            for listing_id, items in rows.fetchall():
                if isinstance(items, str):
                    items = _json.loads(items)
                for pos, item in enumerate(items or []):
                    if item.get('label') or item.get('value'):
                        await conn.execute(text(
                            "INSERT INTO price_items (listing_id, position, label, value) "
                            "VALUES (:lid, :pos, :label, :val)"
                        ), {'lid': listing_id, 'pos': pos, 'label': item.get('label', ''), 'val': item.get('value', '')})
            await conn.execute(text("ALTER TABLE listings DROP COLUMN price_items"))

        # work_type — unused column
        await conn.execute(text("ALTER TABLE listings DROP COLUMN IF EXISTS work_type"))

        # author snapshot columns (denormalized from UserProfile)
        await conn.execute(text(
            "ALTER TABLE listings ADD COLUMN IF NOT EXISTS author_name VARCHAR(200)"
        ))
        await conn.execute(text(
            "ALTER TABLE listings ADD COLUMN IF NOT EXISTS author_avatar_url TEXT"
        ))

        # local read-model for user profiles (populated via Kafka events)
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS user_profiles (
                user_id     INTEGER PRIMARY KEY,
                name        VARCHAR(200),
                avatar_url  TEXT,
                updated_at  TIMESTAMPTZ DEFAULT now()
            )
        """))


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await migrate_schema()
    async with AsyncSessionLocal() as db:
        await seed_test_listings(db)
    consumer_task = asyncio.create_task(run_consumer())
    archive_task = asyncio.create_task(auto_archive_loop())
    yield
    consumer_task.cancel()
    archive_task.cancel()
    await stop_producer()


app = FastAPI(title="Listing Service", version="2.0.0", lifespan=lifespan)
app.include_router(listings.router)
app.include_router(upload.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "listing-service"}
