import asyncio
import json
import logging
import os

from aiokafka import AIOKafkaConsumer
from openai import AsyncOpenAI

from ..database import AsyncSessionLocal
from ..models import ModerationLog
from .producer import publish

logger = logging.getLogger(__name__)

KAFKA_BOOTSTRAP = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "")
LLM_API_KEY = os.getenv("LLM_API_KEY", "no-key")
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")
LLM_VISION_ENABLED = os.getenv("LLM_VISION_ENABLED", "false").lower() in ("1", "true", "yes")

_openai_client: AsyncOpenAI | None = None


def _get_openai_client() -> AsyncOpenAI:
    global _openai_client
    if _openai_client is None:
        kwargs: dict = {"api_key": LLM_API_KEY}
        if LLM_BASE_URL:
            kwargs["base_url"] = LLM_BASE_URL
        _openai_client = AsyncOpenAI(**kwargs)
    return _openai_client


MODERATION_PROMPT = """Ты — строгий модератор маркетплейса для дизайнеров. Проверь объявление и убедись, что оно соответствует правилам платформы.

РАЗРЕШЁННЫЕ КАТЕГОРИИ:
- wb — дизайн карточек, баннеров, инфографики для Wildberries
- ozon — дизайн карточек, баннеров, инфографики для Ozon
- neuro — нейросетевая обработка изображений, AI-арт для маркетплейсов
- labels — дизайн этикеток и упаковки товаров
- live_covers — анимированные/живые обложки для маркетплейсов

ПРАВИЛА ПРОВЕРКИ:
1. Объявление должно относиться к одной из разрешённых категорий дизайна для маркетплейсов
2. Название: не является спамом или бессмысленным набором слов, длина 5–200 символов; общие названия вроде «Дизайн карточек», «Баннеры для WB», «Нейро-арт» — допустимы и не требуют уточнения формата
3. Описание: содержательное, профессиональное, без запрещённого контента (18+, мошенничество, насилие)
4. Цена: реалистичная (от 100 до 1 000 000 рублей), если указана
5. Контакты: допустимы Telegram (с @ или без @, например "taska"), email или номер телефона; отклоняй только если контакт явно отсутствует или очевидно фейковый/бессмысленный
6. Изображение (если есть): допускаются коллажи, рекламные креативы, карточки товаров и портфолио-подборки; не требуй однозначного доказательства авторства по одному изображению; отклоняй только при явно запрещённом контенте (18+, насилие, экстремизм, мошенничество)

РЕШЕНИЯ:
- "approved" — всё соответствует правилам
- "rejected" — явное нарушение одного или нескольких правил
- "manual_review" — только если данных реально недостаточно для решения и нет явных нарушений

ВАЖНО:
- Не считай отсутствие символа "@" в Telegram-контакте ошибкой.
- Не отклоняй объявление из-за формулировок вроде "неясно, чьи это работы" на изображении без других нарушений.
- Не отклоняй объявление из-за "слишком общего" названия — если оно осмысленно и соответствует категории, это допустимо.

Верни СТРОГО JSON (без markdown-блоков):
{
  "decision": "approved" | "rejected" | "manual_review",
  "reason": "краткое объяснение на русском",
  "errors": {
    "title": "описание ошибки или null",
    "description": "описание ошибки или null",
    "image": "описание ошибки или null",
    "price": "описание ошибки или null",
    "contact": "описание ошибки или null"
  }
}"""


async def _llm_moderate(data: dict) -> tuple[str, str, dict]:
    """
    LLM-based moderation via OpenAI-compatible API.
    Returns (decision, reason, errors_dict).
    Falls back to manual_review on any API error.
    """
    title = data.get("title", "")
    description = data.get("description", "")
    category = data.get("category", "")
    base_price = data.get("base_price", "")
    contacts = data.get("contacts", {})
    images = data.get("images", [])

    listing_text = (
        f"Категория: {category}\n"
        f"Название: {title}\n"
        f"Описание: {description or '(не указано)'}\n"
        f"Цена: {base_price or '(не указана)'}\n"
        f"Контакты: {json.dumps(contacts, ensure_ascii=False)}"
    )

    content: list = [
        {"type": "text", "text": MODERATION_PROMPT + "\n\n---\nОБЪЯВЛЕНИЕ:\n" + listing_text},
    ]

    # Include first image for vision moderation only when the model supports it
    if LLM_VISION_ENABLED and isinstance(images, list) and images:
        img_url = images[0].get("url") if isinstance(images[0], dict) else None
        if img_url:
            content.append({"type": "image_url", "image_url": {"url": img_url}})

    try:
        client = _get_openai_client()
        response = await client.chat.completions.create(
            model=LLM_MODEL,
            messages=[{"role": "user", "content": content}],
            response_format={"type": "json_object"},
            temperature=0.1,
            timeout=30,
        )
        raw = response.choices[0].message.content
        result = json.loads(raw)

        decision = result.get("decision", "manual_review")
        if decision not in ("approved", "rejected", "manual_review"):
            decision = "manual_review"

        reason = result.get("reason", "")
        errors = {k: v for k, v in (result.get("errors") or {}).items() if v}
        return decision, reason, errors

    except Exception as e:
        logger.error("LLM API error, fallback to manual_review: %s", e)
        return "manual_review", f"Ошибка LLM API: {e}", {}


async def _process_listing_created(data: dict):
    listing_id: int = data["listing_id"]

    decision, reason, errors = await _llm_moderate(data)

    async with AsyncSessionLocal() as db:
        db.add(ModerationLog(
            content_type="listing",
            content_id=listing_id,
            decision=decision,
            reason=reason,
            rejection_details=errors if errors else None,
        ))
        await db.commit()

    await publish("listing.moderation.result", {
        "listing_id": listing_id,
        "decision": decision,
        "reason": reason,
        "errors": errors,
    })

    logger.info("listing %d → %s | %s", listing_id, decision, reason)


REVIEW_MODERATION_PROMPT = """Ты — строгий модератор маркетплейса для дизайнеров. Проверь отзыв пользователя и убедись, что он соответствует правилам платформы.

ПЛАТФОРМА: маркетплейс дизайн-услуг (карточки товаров, баннеры, инфографика, этикетки, обложки для WB/Ozon).

ПРАВИЛА ПРОВЕРКИ ОТЗЫВА:
1. Текст должен описывать реальный опыт сотрудничества с дизайнером
2. Запрещено: ненормативная лексика, оскорбления, угрозы, дискриминация
3. Запрещено: спам, реклама сторонних услуг, внешние ссылки
4. Запрещено: личные данные (телефоны, адреса, полные ФИО посторонних)
5. Отзыв должен быть релевантен дизайн-услугам на маркетплейсах
6. Оценка (1–5) считается допустимой любой — не является основанием для отклонения

РЕШЕНИЯ:
- "approved" — отзыв соответствует правилам
- "rejected" — явное нарушение правил (укажи поля с ошибками)
- "manual_review" — сомнительный контент, требует проверки вручную

Верни СТРОГО JSON (без markdown-блоков):
{
  "decision": "approved" | "rejected" | "manual_review",
  "reason": "краткое объяснение на русском",
  "errors": {
    "text": "описание ошибки или null"
  }
}"""


async def _llm_moderate_review(data: dict) -> tuple[str, str, dict]:
    """
    LLM-модерация отзыва. Returns (decision, reason, errors_dict).
    Falls back to manual_review on any API error.
    """
    rating = data.get("rating", "")
    text = data.get("text", "")
    tag = data.get("tag", "")

    review_text = (
        f"Оценка: {rating}/5\n"
        f"Тег: {tag or '(не указан)'}\n"
        f"Текст отзыва: {text}"
    )

    content: list = [
        {"type": "text", "text": REVIEW_MODERATION_PROMPT + "\n\n---\nОТЗЫВ:\n" + review_text},
    ]

    try:
        client = _get_openai_client()
        response = await client.chat.completions.create(
            model=LLM_MODEL,
            messages=[{"role": "user", "content": content}],
            response_format={"type": "json_object"},
            temperature=0.1,
            timeout=30,
        )
        raw = response.choices[0].message.content
        result = json.loads(raw)

        decision = result.get("decision", "manual_review")
        if decision not in ("approved", "rejected", "manual_review"):
            decision = "manual_review"

        reason = result.get("reason", "")
        errors = {k: v for k, v in (result.get("errors") or {}).items() if v}
        return decision, reason, errors

    except Exception as e:
        logger.error("LLM API error (review), fallback to manual_review: %s", e)
        return "manual_review", f"Ошибка LLM API: {e}", {}


async def _process_review_submitted(data: dict):
    review_id: int = data["review_id"]

    decision, reason, errors = await _llm_moderate_review(data)

    async with AsyncSessionLocal() as db:
        db.add(ModerationLog(
            content_type="review",
            content_id=review_id,
            decision=decision,
            reason=reason,
            rejection_details=errors if errors else None,
        ))
        await db.commit()

    await publish("review.moderation.result", {
        "review_id": review_id,
        "designer_id": data.get("designer_id"),
        "decision": decision,
        "reason": reason,
        "errors": errors,
    })

    logger.info("review %d → %s | %s", review_id, decision, reason)


async def consume():
    """Long-running Kafka consumer loop with startup retry."""
    while True:
        consumer = AIOKafkaConsumer(
            "listing.created",
            "review.submitted",
            bootstrap_servers=KAFKA_BOOTSTRAP,
            group_id="moderation-service",
            value_deserializer=lambda v: json.loads(v.decode()),
            auto_offset_reset="earliest",
        )
        try:
            await consumer.start()
            logger.info("consumer started")
            async for msg in consumer:
                try:
                    if msg.topic == "listing.created":
                        await _process_listing_created(msg.value)
                    elif msg.topic == "review.submitted":
                        await _process_review_submitted(msg.value)
                except Exception as e:
                    logger.error("error processing %s: %s", msg.topic, e)
        except Exception as e:
            logger.error("consumer error, retrying in 5s: %s", e)
        finally:
            try:
                await consumer.stop()
            except Exception:
                pass
        await asyncio.sleep(5)
