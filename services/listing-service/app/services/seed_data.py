import os
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import DesignerRating, Listing, PriceItem, UserProfile


TEST_USER_ID = 1

TEST_LISTINGS = [
    {
        "id": "promo-test-wb-tier-01",
        "title": "Карточка Wildberries с активным продвижением",
        "description": "Тестовое объявление для проверки tier-продвижения в ленте.",
        "category": "wb",
        "base_price": 2500,
        "images": [{"url": "/test1.jpg"}],
        "tags": ["карточки", "маркетплейс", "тест"],
        "views": 128,
        "responses": 12,
    },
    {
        "id": "promo-test-wb-boost1",
        "title": "Быстрый дизайн карточки для буста",
        "description": "Тестовое объявление для проверки boost-слота.",
        "category": "wb",
        "base_price": 1800,
        "images": [{"url": "/test2.jpg"}],
        "tags": ["буст", "дизайн", "тест"],
        "views": 84,
        "responses": 7,
    },
    {
        "id": "promo-test-ozon-tier",
        "title": "Инфографика для Ozon с премиум продвижением",
        "description": "Тестовое объявление для проверки продвижения в другой категории.",
        "category": "ozon",
        "base_price": 3200,
        "images": [{"url": "/test3.jpg"}],
        "tags": ["ozon", "инфографика", "тест"],
        "views": 210,
        "responses": 18,
    },
    {
        "id": "promo-test-expired01",
        "title": "Объявление с истекшим продвижением",
        "description": "Нужно для проверки, что истекшее продвижение не блокирует покупку нового.",
        "category": "neuro",
        "base_price": 4500,
        "images": [{"url": "/test4.jpg"}],
        "tags": ["нейросети", "истекшее", "тест"],
        "views": 63,
        "responses": 5,
    },
]


async def seed_test_listings(db: AsyncSession) -> None:
    if os.getenv("SEED_TEST_DATA", "true").lower() not in {"1", "true", "yes"}:
        return

    profile = await db.get(UserProfile, TEST_USER_ID)
    if not profile:
        db.add(UserProfile(user_id=TEST_USER_ID, name="Тестовый дизайнер", avatar_url=None))

    rating = await db.get(DesignerRating, TEST_USER_ID)
    if not rating:
        db.add(DesignerRating(designer_id=TEST_USER_ID, rating=4.8, reviews_count=24))

    now = datetime.now(timezone.utc)
    for index, item in enumerate(TEST_LISTINGS):
        listing = await db.get(Listing, item["id"])
        if not listing:
            listing = Listing(
                id=item["id"],
                user_id=TEST_USER_ID,
                author_name="Тестовый дизайнер",
                author_avatar_url=None,
                status="active",
                created_at=now - timedelta(hours=index + 1),
                updated_at=now,
            )
            db.add(listing)

        for field in (
            "title",
            "description",
            "category",
            "base_price",
            "images",
            "tags",
            "views",
            "responses",
        ):
            setattr(listing, field, item[field])
        listing.status = "active"

        result = await db.execute(select(PriceItem).where(PriceItem.listing_id == item["id"]))
        if not result.scalars().first():
            db.add(PriceItem(listing_id=item["id"], position=0, label="Базовый дизайн", value=f"{item['base_price']} ₽"))

    await db.commit()
