from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, model_validator


class PriceItemCreate(BaseModel):
    label: str = ""
    value: str = ""


class PriceItemResponse(BaseModel):
    label: str
    value: str

    model_config = {"from_attributes": True}


class ListingCreate(BaseModel):
    title: str
    description: str = ""
    category: str
    base_price: Optional[int] = None
    price_items: List[PriceItemCreate] = []
    images: List[Dict[str, Any]] = []
    tags: List[str] = []
    deadline: Optional[str] = None
    contacts: Dict[str, Any] = {}


class ListingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    base_price: Optional[int] = None
    price_items: Optional[List[PriceItemCreate]] = None
    images: Optional[List[Dict[str, Any]]] = None
    tags: Optional[List[str]] = None
    deadline: Optional[str] = None
    contacts: Optional[Dict[str, Any]] = None
    status: Optional[str] = None


class AuthorInfo(BaseModel):
    name: Optional[str] = None
    avatar_url: Optional[str] = None


class ListingResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    base_price: Optional[int] = None
    price_items: List[PriceItemResponse] = []
    images: List[Dict[str, Any]] = []
    tags: List[str] = []
    deadline: Optional[str] = None
    contacts: Dict[str, Any] = {}
    status: str
    moderation_details: Optional[Dict[str, Any]] = None
    views: int = 0
    responses: int = 0
    rating: Optional[float] = None
    reviews_count: int = 0
    user_id: int
    author_name: Optional[str] = None
    author_avatar_url: Optional[str] = None
    user: Optional[AuthorInfo] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}

    @model_validator(mode="after")
    def populate_user(self) -> "ListingResponse":
        if self.user is None and (self.author_name or self.author_avatar_url):
            self.user = AuthorInfo(
                name=self.author_name,
                avatar_url=self.author_avatar_url,
            )
        return self
