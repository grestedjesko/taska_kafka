import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, Query

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("uvicorn.access").addFilter(
    type("_HealthFilter", (logging.Filter,), {"filter": lambda self, r: "/health" not in r.getMessage()})()
)
from sqlalchemy import func, select

from .database import AsyncSessionLocal, init_db
from .kafka.consumer import consume
from .models import ModerationLog
from shared.auth import require_admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    asyncio.create_task(consume())
    yield


app = FastAPI(title="Moderation Service", version="1.0.0", lifespan=lifespan)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "moderation-service"}


@app.get("/moderation/logs/{content_id}")
async def get_moderation_logs(
    content_id: int,
    content_type: Optional[str] = Query(None),
):
    async with AsyncSessionLocal() as db:
        query = select(ModerationLog).where(ModerationLog.content_id == content_id)
        if content_type:
            query = query.where(ModerationLog.content_type == content_type)
        result = await db.execute(query)
        logs = result.scalars().all()

    return [
        {
            "id": log.id,
            "content_type": log.content_type,
            "content_id": log.content_id,
            "decision": log.decision,
            "reason": log.reason,
            "rejection_details": log.rejection_details,
            "created_at": log.created_at,
        }
        for log in logs
    ]


@app.get("/moderation/admin/logs")
async def admin_moderation_logs(
    decision: Optional[str] = Query(None),
    content_type: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0),
    _admin=Depends(require_admin),
):
    async with AsyncSessionLocal() as db:
        query = select(ModerationLog)
        if decision:
            query = query.where(ModerationLog.decision == decision)
        if content_type:
            query = query.where(ModerationLog.content_type == content_type)
        query = query.order_by(ModerationLog.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(query)
        logs = result.scalars().all()

    return [
        {
            "id": log.id,
            "content_type": log.content_type,
            "content_id": log.content_id,
            "decision": log.decision,
            "reason": log.reason,
            "rejection_details": log.rejection_details,
            "created_at": log.created_at,
        }
        for log in logs
    ]


@app.get("/moderation/admin/stats")
async def admin_moderation_stats(_admin=Depends(require_admin)):
    """Статистика модерации: кол-во решений по типам."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(ModerationLog.decision, func.count(ModerationLog.id).label("cnt"))
            .group_by(ModerationLog.decision)
        )
        rows = result.all()

    stats = {row.decision: row.cnt for row in rows}
    return {
        "approved": stats.get("approved", 0),
        "rejected": stats.get("rejected", 0),
        "manual_review": stats.get("manual_review", 0),
        "total": sum(stats.values()),
    }
