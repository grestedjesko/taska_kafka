from typing import Optional

from fastapi import APIRouter, Query

from ..services.feed_builder import build_and_cache, get_feed, invalidate_feed

router = APIRouter(prefix="/feed", tags=["feed"])


@router.get("/")
async def get_feed_endpoint(
    category: Optional[str] = Query(
        None,
        description="Category slug (wb, ozon, neuro, labels, live_covers). "
                    "Omit for the cross-category main feed.",
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    """
    Returns a paginated feed.

    Without ?category  → cross-category main feed:
      tier+boost from each category (wb→ozon→neuro→labels→live_covers),
      then organic tail (new / popular interleaved).

    With ?category=X   → single-category feed:
      tier (slot 1) → boost (slot 2) → organic-new → organic-popular → organic-new
      → tier (slot 6 if available) → …
    """
    return await get_feed(category=category, page=page, page_size=page_size)


@router.post("/rebuild")
async def force_rebuild(
    category: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    """Force-rebuild the feed cache. Useful for admin/debugging."""
    feed = await build_and_cache(category=category, page=page, page_size=page_size)
    return {"ok": True, "meta": feed["meta"]}


@router.post("/invalidate")
async def force_invalidate():
    """Invalidate the entire feed cache. Next request rebuilds from scratch."""
    await invalidate_feed()
    return {"ok": True}
