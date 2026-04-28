from sqlalchemy import CheckConstraint, Column, Integer, String, Text, DateTime, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSON
from .database import Base

# Теги отзывов — быстрый выбор при оставлении отзыва
REVIEW_TAGS = (
    "Качество работы",
    "Соблюдение сроков",
    "Коммуникация",
    "Цена/качество",
    "Рекомендую",
)

# Возможные статусы (аналогично листингам)
REVIEW_STATUSES = ("pending_moderation", "active", "rejected")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    designer_id = Column(Integer, nullable=False, index=True)  # user_id из auth-service
    author_id = Column(Integer, nullable=False, index=True)
    listing_id = Column(String(22), nullable=True)             # к какому объявлению

    rating = Column(Integer, nullable=False)                  # 1–5
    text = Column(Text, nullable=False)
    tag = Column(String(100), nullable=True)

    status = Column(String(30), default="pending_moderation", nullable=False, index=True)
    moderation_details = Column(JSON, nullable=True)          # {text: "..."}

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("author_id", "designer_id", name="uq_author_designer"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="ck_rating_range"),
        CheckConstraint(
            f"tag IS NULL OR tag IN ({', '.join(repr(t) for t in ('Качество работы', 'Соблюдение сроков', 'Коммуникация', 'Цена/качество', 'Рекомендую'))})",
            name="ck_tag_valid",
        ),
    )
