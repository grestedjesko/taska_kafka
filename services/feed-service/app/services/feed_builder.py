"""
Feed builder service.

Feed slot layout per category (desktop 6 visible / mobile 2 visible):
  pos 1 → tier   (standard/premium — anti-monopoly weighted sampling)
  pos 2 → boost  (most-recent active boost, activated_at DESC)
  pos 3 → organic-new     (created_at DESC)
  pos 4 → organic-popular (responses DESC)
  pos 5 → organic-new
  pos 6 → tier   (second tier if available, else organic)
  pos 7+→ interleave organic-new / organic-popular

Cross-category (main) feed:
  For each of the 5 categories collect top-1 tier + top-1 boost,
  interleave in category order, then append organic tail from all categories.
"""

import asyncio
import json
import os
import random
from typing import Optional

import httpx

from ..cache.redis_client import FEED_TTL, get_redis, invalidate_all_feeds

LISTING_SERVICE_URL = os.getenv("LISTING_SERVICE_URL", "http://listing-service:8000")
PROMOTION_SERVICE_URL = os.getenv("PROMOTION_SERVICE_URL", "http://promotion-service:8000")

CATEGORIES = ("wb", "ozon", "neuro", "labels", "live_covers")
DEFAULT_PAGE_SIZE = 20
ORGANIC_POOL_SIZE = 40  # items fetched per sort for organic pools


# ── HTTP helpers ─────────────────────────────────────────────────────────────

async def _fetch_active_promotions(category: Optional[str]) -> list[dict]:
    params = {}
    if category:
        params["category"] = category
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(f"{PROMOTION_SERVICE_URL}/promotions/active", params=params)
        resp.raise_for_status()
        return resp.json()


async def _fetch_listings(
    category: Optional[str],
    sort: str = "created_at",
    limit: int = ORGANIC_POOL_SIZE,
    offset: int = 0,
) -> list[dict]:
    params: dict = {"status": "active", "limit": limit, "offset": offset, "sort": sort}
    if category:
        params["category"] = category
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(f"{LISTING_SERVICE_URL}/listings/", params=params)
        resp.raise_for_status()
        return resp.json()


# ── Organic helpers ──────────────────────────────────────────────────────────

def _interleave(new_pool: list[dict], popular_pool: list[dict]) -> list[dict]:
    """
    Interleave new and popular organic listings 1:1, skipping duplicates.
    Result never contains the same listing_id twice.
    """
    seen: set = set()
    result: list[dict] = []
    ni, pi = 0, 0
    while ni < len(new_pool) or pi < len(popular_pool):
        if ni < len(new_pool):
            item = new_pool[ni]
            ni += 1
            if item["id"] not in seen:
                seen.add(item["id"])
                result.append(item)
        if pi < len(popular_pool):
            item = popular_pool[pi]
            pi += 1
            if item["id"] not in seen:
                seen.add(item["id"])
                result.append(item)
    return result


# ── Anti-monopoly tier weighting ──────────────────────────────────────────────

def _rotation_weight(promo: dict) -> float:
    """
    Mirrors promotion_logic.rotation_weight() — computed here so feed-service
    doesn't need to import from promotion-service directly.
    """
    CPV_AVG = 10
    daily_budget = promo.get("daily_budget_rub", 213)
    impressions = promo.get("impressions_today", 0)
    score = promo.get("score", 1.0)

    daily_cap = max(1, daily_budget // CPV_AVG)
    budget_remaining = max(0.1, 1.0 - impressions / daily_cap)
    fatigue_penalty = 1.0 / (1.0 + impressions)
    noise = random.uniform(0.7, 1.3)
    return score * budget_remaining * fatigue_penalty * noise


def _pick_tier(tier_promos: list[dict], n: int, exclude_ids: set) -> list[dict]:
    """Weighted random sample of up to n tier promos, excluding already-used ids."""
    candidates = [p for p in tier_promos if p["listing_id"] not in exclude_ids]
    if not candidates:
        return []
    weights = [max(0.001, _rotation_weight(p)) for p in candidates]
    k = min(n, len(candidates))
    chosen = random.choices(candidates, weights=weights, k=k)
    # deduplicate while preserving order
    seen: set = set()
    result: list[dict] = []
    for p in chosen:
        if p["listing_id"] not in seen:
            seen.add(p["listing_id"])
            result.append(p)
    return result


# ── Slot assembly ────────────────────────────────────────────────────────────

def _assemble_slots(
    tier_items: list[dict],
    boost_items: list[dict],
    organic: list[dict],
    page_size: int,
) -> list[dict]:
    """
    Assemble final feed page:
      pos 1 → tier
      pos 2 → boost
      pos 3 → organic-new (from organic, odd indices)
      pos 4 → organic-popular (from organic, even indices)
      pos 5 → organic-new
      pos 6 → tier (second)
      pos 7+→ organic continues

    Slots without a paid candidate fall back to the next organic item.
    """
    promoted_ids: set = set()

    def _mark(item: dict, slot: str) -> dict:
        promoted_ids.add(item["id"])
        return {**item, "_promo_slot": slot}

    slot_plan: list[dict] = []

    # Tier slot 1
    if tier_items:
        t = tier_items[0]
        listing_id = t["listing_id"]
        # We annotate with promo info but need the full listing dict from organic pool
        slot_plan.append({"_promo": t, "_slot": "tier"})
        promoted_ids.add(str(listing_id))
    
    # Boost slot
    if boost_items:
        b = boost_items[0]
        slot_plan.append({"_promo": b, "_slot": "boost"})
        promoted_ids.add(str(b["listing_id"]))

    # Tier slot 2 (pos 6 on desktop)
    if len(tier_items) > 1:
        t2 = tier_items[1]
        slot_plan.append({"_promo": t2, "_slot": "tier"})
        promoted_ids.add(str(t2["listing_id"]))

    return slot_plan


def _build(
    promotions: list[dict],
    new_listings: list[dict],
    popular_listings: list[dict],
    page: int = 1,
    page_size: int = DEFAULT_PAGE_SIZE,
) -> dict:
    tier_promos = [p for p in promotions if p.get("plan") in ("standard", "premium")]
    boost_promos = sorted(
        [p for p in promotions if p.get("plan") == "boost"],
        key=lambda p: p.get("activated_at") or "",
        reverse=True,
    )

    # Pick tier candidates via weighted sampling
    tier_chosen = _pick_tier(tier_promos, n=2, exclude_ids=set())
    boost_chosen = boost_promos[:1]

    paid_listing_ids = {str(p["listing_id"]) for p in tier_chosen + boost_chosen}

    # Build organic tail: interleaved new + popular, excluding promoted
    new_filtered = [l for l in new_listings if str(l["id"]) not in paid_listing_ids]
    pop_filtered = [l for l in popular_listings if str(l["id"]) not in paid_listing_ids]
    organic = _interleave(new_filtered, pop_filtered)

    # Build listing lookup from both pools
    listings_by_id: dict = {str(l["id"]): l for l in new_listings + popular_listings}

    promoted: list[dict] = []

    # Tier slot 1 (position 1)
    if tier_chosen:
        listing = listings_by_id.get(str(tier_chosen[0]["listing_id"]))
        if listing:
            promoted.append({**listing, "_promo": {"slot": "tier", "plan": tier_chosen[0]["plan"]}})

    # Boost slot (position 2)
    if boost_chosen:
        listing = listings_by_id.get(str(boost_chosen[0]["listing_id"]))
        if listing:
            promoted.append({**listing, "_promo": {"slot": "boost", "plan": "boost"}})

    # Tier slot 2 (position 6 on desktop)
    if len(tier_chosen) > 1:
        listing = listings_by_id.get(str(tier_chosen[1]["listing_id"]))
        if listing:
            promoted.append({**listing, "_promo": {"slot": "tier2", "plan": tier_chosen[1]["plan"]}})

    # Pagination slice for organic tail
    offset = (page - 1) * page_size
    organic_page = organic[offset: offset + page_size]

    return {
        "promoted": promoted,
        "regular": organic_page,
        "meta": {
            "promoted_count": len(promoted),
            "regular_count": len(organic_page),
            "total": len(promoted) + len(organic),
            "page": page,
            "page_size": page_size,
            "has_more": (offset + page_size) < len(organic),
        },
    }


# ── Cross-category (main) feed ────────────────────────────────────────────────

async def _build_cross_category(page: int = 1, page_size: int = DEFAULT_PAGE_SIZE) -> dict:
    """
    Main feed across all categories:
      Per category: top-1 tier (weighted) + top-1 boost
      Order: wb → ozon → neuro → labels → live_covers
      Then organic tail from all categories (new/popular interleaved)
    """
    # Fetch all active promotions + global organic pools in parallel
    promo_tasks = [_fetch_active_promotions(cat) for cat in CATEGORIES]
    organic_new_task = _fetch_listings(None, sort="created_at", limit=ORGANIC_POOL_SIZE)
    organic_pop_task = _fetch_listings(None, sort="responses", limit=ORGANIC_POOL_SIZE)

    results = await asyncio.gather(
        *promo_tasks, organic_new_task, organic_pop_task,
        return_exceptions=True,
    )

    per_category_promos = results[:5]
    new_listings = results[5] if not isinstance(results[5], Exception) else []
    popular_listings = results[6] if not isinstance(results[6], Exception) else []

    listings_by_id: dict = {str(l["id"]): l for l in new_listings + popular_listings}
    promoted: list[dict] = []
    paid_ids: set = set()

    for i, cat in enumerate(CATEGORIES):
        cat_promos = per_category_promos[i]
        if isinstance(cat_promos, Exception):
            continue

        # Tier slot for this category
        tier_promos = [p for p in cat_promos if p.get("plan") in ("standard", "premium")]
        tier_chosen = _pick_tier(tier_promos, n=1, exclude_ids=paid_ids)
        if tier_chosen:
            lid = str(tier_chosen[0]["listing_id"])
            listing = listings_by_id.get(lid)
            if listing:
                promoted.append({**listing, "_promo": {"slot": "tier", "plan": tier_chosen[0]["plan"], "category": cat}})
                paid_ids.add(lid)

        # Boost slot for this category
        boost_promos = sorted(
            [p for p in cat_promos if p.get("plan") == "boost" and str(p["listing_id"]) not in paid_ids],
            key=lambda p: p.get("activated_at") or "",
            reverse=True,
        )
        if boost_promos:
            lid = str(boost_promos[0]["listing_id"])
            listing = listings_by_id.get(lid)
            if listing:
                promoted.append({**listing, "_promo": {"slot": "boost", "plan": "boost", "category": cat}})
                paid_ids.add(lid)

    # Organic tail: interleaved, excluding promoted
    new_filtered = [l for l in new_listings if str(l["id"]) not in paid_ids]
    pop_filtered = [l for l in popular_listings if str(l["id"]) not in paid_ids]
    organic = _interleave(new_filtered, pop_filtered)

    offset = (page - 1) * page_size
    organic_page = organic[offset: offset + page_size]

    return {
        "promoted": promoted,
        "regular": organic_page,
        "meta": {
            "promoted_count": len(promoted),
            "regular_count": len(organic_page),
            "total": len(promoted) + len(organic),
            "page": page,
            "page_size": page_size,
            "has_more": (offset + page_size) < len(organic),
        },
    }


# ── Cache wrappers ────────────────────────────────────────────────────────────

def _cache_key(category: Optional[str], page: int, page_size: int) -> str:
    cat = category or "all"
    return f"feed:{cat}:{page}:{page_size}"


async def build_and_cache(
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = DEFAULT_PAGE_SIZE,
) -> dict:
    if not category:
        feed = await _build_cross_category(page=page, page_size=page_size)
    else:
        promotions, new_listings, popular_listings = [], [], []
        try:
            promotions = await _fetch_active_promotions(category)
        except Exception as e:
            print(f"[feed] Could not fetch promotions for {category}: {e}")

        try:
            new_listings, popular_listings = await asyncio.gather(
                _fetch_listings(category, sort="created_at", limit=ORGANIC_POOL_SIZE),
                _fetch_listings(category, sort="responses", limit=ORGANIC_POOL_SIZE),
            )
        except Exception as e:
            print(f"[feed] Could not fetch listings for {category}: {e}")

        feed = _build(promotions, new_listings, popular_listings, page=page, page_size=page_size)

    key = _cache_key(category, page, page_size)
    try:
        r = await get_redis()
        await r.setex(key, FEED_TTL, json.dumps(feed, default=str))
    except Exception as e:
        print(f"[feed] Redis write failed: {e}")

    return feed


async def get_feed(
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = DEFAULT_PAGE_SIZE,
) -> dict:
    key = _cache_key(category, page, page_size)
    try:
        r = await get_redis()
        cached = await r.get(key)
        if cached:
            return json.loads(cached)
    except Exception as e:
        print(f"[feed] Redis read failed: {e}")

    return await build_and_cache(category, page, page_size)


async def invalidate_feed():
    await invalidate_all_feeds()
