import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)

from .database import AsyncSessionLocal, init_db
from .kafka.producer import stop_producer
from .routers import promotions
from .services.expiry_worker import check_expired_promotions
from .services.seed_data import seed_test_promotions


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as db:
        await seed_test_promotions(db)
    asyncio.create_task(check_expired_promotions())
    yield
    await stop_producer()


app = FastAPI(title="Promotion Service", version="1.0.0", lifespan=lifespan)
app.include_router(promotions.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "promotion-service"}
