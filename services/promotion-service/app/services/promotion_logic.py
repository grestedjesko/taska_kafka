"""
Promotion business logic: pricing, scoring, and plan configuration.

Two plan types:
  boost — 150₽ / 24 h  → dedicated boost slot (position 2 in feed)
            sorted by activated_at DESC; no score-based rotation
  tier  — flexible: caller supplies daily_budget_rub + duration_days
            price_paid = daily_budget_rub × duration_days
            score      = linear interpolation 30–90 across the 150–3000 ₽/day range
            duration_h = duration_days × 24

UI presets for tier (shown as ready-made package cards):
  "Продвижение"  → 213 ₽/day × 7 days  = 1 490 ₽
  "Максимум"     → 285 ₽/day × 14 days = 3 990 ₽

Feed slot layout per category (desktop 6 visible / mobile 2 visible):
  pos 1 → tier   (anti-monopoly weighted sampling)
  pos 2 → boost  (most-recent, activated_at DESC)
  pos 3 → organic-new     (created_at DESC)
  pos 4 → organic-popular (responses DESC)
  pos 5 → organic-new
  pos 6 → tier   (second candidate, if any)
  pos 7+→ interleave new / popular

Anti-monopoly weight = score × budget_remaining_pct × fatigue_penalty × noise(±30%)
"""

import random
from datetime import datetime, timedelta, timezone

CPV_MIN = 5    # optimistic ₽/view
CPV_MAX = 20   # pessimistic ₽/view
CPV_AVG = 10   # used for daily_cap

TIER_SCORE_MIN = 30.0
TIER_SCORE_MAX = 90.0
TIER_BUDGET_MIN = 150
TIER_BUDGET_MAX = 3000

BOOST_PLAN = {
    "plan": "boost",
    "price": 150,
    "duration_h": 24,
    "daily_budget_rub": 150,
    "score_base": 0.0,
    "slot_type": "boost",
    "description": "Буст на 1 день — позиция 2 в категории",
    "forecast": {"min": 8, "max": 30},
}

# Computed once at import time — score for each preset
_SCORE_STANDARD = TIER_SCORE_MIN + (213 - TIER_BUDGET_MIN) / (TIER_BUDGET_MAX - TIER_BUDGET_MIN) * (TIER_SCORE_MAX - TIER_SCORE_MIN)
_SCORE_PREMIUM = TIER_SCORE_MIN + (285 - TIER_BUDGET_MIN) / (TIER_BUDGET_MAX - TIER_BUDGET_MIN) * (TIER_SCORE_MAX - TIER_SCORE_MIN)

# Ready-made tier presets returned by /plans for the UI cards
TIER_PRESETS = [
    {
        "plan": "tier",
        "label": "Продвижение",
        "daily_budget_rub": 213,
        "duration_days": 7,
        "price": 1490,
        "duration_h": 168,
        "score_base": _SCORE_STANDARD,
        "slot_type": "tier",
        "description": "Продвижение — 7 дней ротации",
        "forecast": {"min": 1490 // CPV_MAX, "max": 1490 // CPV_MIN},
        "popular": False,
    },
    {
        "plan": "tier",
        "label": "Максимум",
        "daily_budget_rub": 285,
        "duration_days": 14,
        "price": 3990,
        "duration_h": 336,
        "score_base": _SCORE_PREMIUM,
        "slot_type": "tier",
        "description": "Максимум — 14 дней, высший приоритет",
        "forecast": {"min": 3990 // CPV_MAX, "max": 3990 // CPV_MIN},
        "popular": True,
    },
]


def get_boost_config() -> dict:
    return BOOST_PLAN.copy()


def score_for_daily_budget(daily_budget_rub: int) -> float:
    """
    Linear interpolation: 150 ₽/day → 30.0, 3000 ₽/day → 90.0.
    Clamped to [TIER_SCORE_MIN, TIER_SCORE_MAX].
    """
    ratio = (daily_budget_rub - TIER_BUDGET_MIN) / (TIER_BUDGET_MAX - TIER_BUDGET_MIN)
    ratio = max(0.0, min(1.0, ratio))
    return TIER_SCORE_MIN + ratio * (TIER_SCORE_MAX - TIER_SCORE_MIN)


def validate_tier_params(daily_budget_rub: int, duration_days: int) -> None:
    if not (TIER_BUDGET_MIN <= daily_budget_rub <= TIER_BUDGET_MAX):
        raise ValueError(
            f"daily_budget_rub must be between {TIER_BUDGET_MIN} and {TIER_BUDGET_MAX}"
        )
    if not (1 <= duration_days <= 30):
        raise ValueError("duration_days must be between 1 and 30")


def forecast_views(total_budget_rub: int) -> dict:
    return {
        "min": total_budget_rub // CPV_MAX,
        "max": total_budget_rub // CPV_MIN,
    }


def expires_at(duration_hours: int) -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=duration_hours)


def rotation_weight(score: float, impressions_today: int, daily_budget_rub: int) -> float:
    """
    Anti-monopoly weight for tier-slot weighted sampling in feed-service.

    score              — plan weight derived from daily_budget (30–90)
    budget_remaining   — fraction of today's budget still unspent; floor 0.1
    fatigue_penalty    — penalises listings that already got many views today
    noise ±30%         — randomness prevents a single highest-bidder monopoly
    """
    daily_cap = max(1, daily_budget_rub // CPV_AVG)
    budget_remaining = max(0.1, 1.0 - impressions_today / daily_cap)
    fatigue_penalty = 1.0 / (1.0 + impressions_today)
    noise = random.uniform(0.7, 1.3)
    return score * budget_remaining * fatigue_penalty * noise
