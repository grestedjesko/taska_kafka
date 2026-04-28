from sqlalchemy import Column, DateTime, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSON
from .database import Base


class ModerationLog(Base):
    __tablename__ = "moderation_logs"

    id = Column(Integer, primary_key=True)
    content_type = Column(String(10), nullable=False, index=True)  # "listing" | "review"
    content_id = Column(String(22), nullable=False, index=True)
    decision = Column(String(20), nullable=False)
    reason = Column(Text, default="")
    rejection_details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
