import base64
import uuid

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, JSON
from sqlalchemy.orm import relationship
from .database import Base


def generate_id() -> str:
    """22-char URL-safe base64 UUID (opaque, compact, no sequential leakage)."""
    return base64.urlsafe_b64encode(uuid.uuid4().bytes).rstrip(b"=").decode()


class UserProfile(Base):
    """
    Local read-model: snapshot of user data consumed from auth-service events.
    Listing-service owns this projection independently — no runtime calls to auth-service.
    """
    __tablename__ = "user_profiles"

    user_id = Column(Integer, primary_key=True)
    name = Column(String(200), nullable=True)
    avatar_url = Column(Text, nullable=True)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )


class DesignerRating(Base):
    __tablename__ = "designer_ratings"

    designer_id = Column(Integer, primary_key=True)
    rating = Column(Float, default=0.0, nullable=False)
    reviews_count = Column(Integer, default=0, nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )


CATEGORIES = ("wb", "ozon", "neuro", "labels", "live_covers")

CATEGORY_LABELS = {
    "wb": "Wildberries",
    "ozon": "Ozon",
    "neuro": "Нейросети",
    "labels": "Этикетки",
    "live_covers": "Живые обложки",
}

STATUSES = ("draft", "pending_moderation", "active", "rejected", "paused", "archived")


class PriceItem(Base):
    __tablename__ = "price_items"

    id = Column(Integer, primary_key=True)
    listing_id = Column(String(22), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    position = Column(Integer, nullable=False, default=0)
    label = Column(String(200), nullable=False, default="")
    value = Column(String(200), nullable=False, default="")


class Listing(Base):
    __tablename__ = "listings"

    id = Column(String(22), primary_key=True, default=generate_id, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, default="")
    category = Column(String(50), nullable=False, index=True)

    base_price = Column(Integer, nullable=True)
    price_items = relationship("PriceItem", order_by=PriceItem.position, cascade="all, delete-orphan")

    images = Column(JSON, default=list)
    tags = Column(ARRAY(String), default=list)
    deadline = Column(String(100), nullable=True)
    contacts = Column(JSON, default=dict)

    status = Column(String(30), default="pending_moderation", nullable=False, index=True)
    moderation_details = Column(JSON, nullable=True)
    views = Column(Integer, default=0)
    responses = Column(Integer, default=0)

    user_id = Column(Integer, nullable=False, index=True)
    author_name = Column(String(200), nullable=True)
    author_avatar_url = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )
