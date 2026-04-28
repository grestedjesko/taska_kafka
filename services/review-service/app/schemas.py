from datetime import datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    designer_id: int
    listing_id: Optional[str] = None
    rating: int = Field(..., ge=1, le=5)
    text: str = Field(..., min_length=5, max_length=2000)
    tag: Optional[str] = None


class ReviewResponse(BaseModel):
    id: int
    designer_id: int
    author_id: int
    listing_id: Optional[str] = None
    rating: int
    text: str
    tag: Optional[str] = None
    status: str = "pending_moderation"
    moderation_details: Optional[Dict[str, Any]] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DesignerRatingSummary(BaseModel):
    designer_id: int
    average_rating: float
    reviews_count: int
