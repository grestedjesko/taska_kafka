import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)

from sqlalchemy import text

from .database import engine, init_db
from .kafka.producer import stop_producer
from .routers import auth


async def migrate_schema():
    async with engine.begin() as conn:
        await conn.execute(text("""
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='users' AND column_name='avatar_url'
                    AND character_maximum_length IS NOT NULL
                ) THEN
                    ALTER TABLE users ALTER COLUMN avatar_url TYPE TEXT;
                END IF;
            END $$;
        """))


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await migrate_schema()
    yield
    await stop_producer()


app = FastAPI(title="Auth Service", version="1.0.0", lifespan=lifespan)
app.include_router(auth.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "auth-service"}
