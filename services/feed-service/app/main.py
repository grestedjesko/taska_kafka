import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)

from .kafka.consumer import consume
from .routers import feed


@asynccontextmanager
async def lifespan(app: FastAPI):
    asyncio.create_task(consume())
    yield


app = FastAPI(title="Feed Service", version="1.0.0", lifespan=lifespan)
app.include_router(feed.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "feed-service"}
