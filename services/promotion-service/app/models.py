from sqlalchemy import Boolean, Column, Date, DateTime, Float, Integer, String, func
from .database import Base


class Promotion(Base):
    __tablename__ = "promotions"

    id = Column(Integer, primary_key=True, index=True)
    listing_id = Column(String(22), nullable=False, index=True)
    user_id = Column(Integer, nullable=False, index=True)

    category = Column(String(50), nullable=True, index=True)

    plan = Column(String(20), nullable=False)

    price_paid = Column(Integer, nullable=False)

    daily_budget_rub = Column(Integer, nullable=False, default=0)

    duration_hours = Column(Integer, nullable=False)

    score = Column(Float, default=0.0, nullable=False)

    impressions_today = Column(Integer, default=0, nullable=False)
    impressions_reset_date = Column(Date, nullable=True)

    is_active = Column(Boolean, default=False, nullable=False)
    activated_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    purchased_at = Column(DateTime(timezone=True), server_default=func.now())
