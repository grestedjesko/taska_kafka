import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)

from sqlalchemy import text

from .database import engine, init_db
from .kafka.consumer import run_consumer
from .kafka.producer import stop_producer
from .routers import reviews


async def migrate_schema():
    async with engine.begin() as conn:
        await conn.execute(text("""
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'ck_rating_range'
                ) THEN
                    ALTER TABLE reviews
                        ADD CONSTRAINT ck_rating_range CHECK (rating BETWEEN 1 AND 5);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'ck_tag_valid'
                ) THEN
                    ALTER TABLE reviews
                        ADD CONSTRAINT ck_tag_valid CHECK (
                            tag IS NULL OR tag IN (
                                'Качество работы', 'Соблюдение сроков',
                                'Коммуникация', 'Цена/качество', 'Рекомендую'
                            )
                        );
                END IF;
            END $$;
        """))


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await migrate_schema()
    asyncio.create_task(run_consumer())
    yield
    await stop_producer()


app = FastAPI(title="Review Service", version="1.0.0", lifespan=lifespan)
app.include_router(reviews.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "review-service"}
