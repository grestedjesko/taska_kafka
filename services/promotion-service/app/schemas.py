from datetime import date, datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, model_validator


class BuyPromotionRequest(BaseModel):
    listing_id: str
    category: Optional[str] = None
    plan: str        

    daily_budget_rub: Optional[int] = None
    duration_days: Optional[int] = None

    @model_validator(mode="after")
    def check_tier_params(self) -> "BuyPromotionRequest":
        if self.plan == "tier":
            if self.daily_budget_rub is None or self.duration_days is None:
                raise ValueError("daily_budget_rub and duration_days are required for tier plan")
        return self


class PromotionResponse(BaseModel):
    id: int
    listing_id: str
    user_id: int
    category: Optional[str]
    plan: str
    price_paid: int
    daily_budget_rub: int
    duration_hours: int
    score: float
    impressions_today: int
    is_active: bool
    activated_at: Optional[datetime]
    expires_at: Optional[datetime]
    purchased_at: datetime

    model_config = {"from_attributes": True}


class BatchImpressionRequest(BaseModel):
    ids: List[int]


class PresetInfo(BaseModel):
    """A ready-made tier preset or the boost plan returned by /plans."""
    plan: str
    label: str
    price: int
    daily_budget_rub: int
    duration_days: int
    duration_h: int
    slot_type: str
    description: str
    forecast: Dict[str, Any]
    popular: bool = False
