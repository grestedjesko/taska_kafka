import hashlib
import hmac
import logging
import os
import random
import string

import aiosmtplib
import redis.asyncio as aioredis
from email.mime.text import MIMEText

logger = logging.getLogger(__name__)

REDIS_URL        = os.environ.get("REDIS_URL", "redis://localhost:6379")
OTP_TTL          = 300  # 5 minutes
OTP_PREFIX       = "otp:"

SMTP_HOST        = os.environ.get("SMTP_HOST", "")
SMTP_PORT        = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER        = os.environ.get("SMTP_USER", "")
SMTP_PASS        = os.environ.get("SMTP_PASS", "")
SMTP_FROM        = os.environ.get("SMTP_FROM", "noreply@taskacat.ru")

OTP_BRIDGE_SECRET = os.environ.get("OTP_BRIDGE_SECRET", "otp_bridge_secret_change_me")

_redis: aioredis.Redis | None = None


def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(REDIS_URL, decode_responses=True)
    return _redis


def generate_otp() -> str:
    return "".join(random.choices(string.digits, k=6))


def derive_password(email: str) -> str:
    return hmac.new(
        OTP_BRIDGE_SECRET.encode(),
        email.lower().encode(),
        hashlib.sha256,
    ).hexdigest()


async def store_otp(email: str, code: str) -> None:
    r = get_redis()
    await r.set(OTP_PREFIX + email.lower(), code, ex=OTP_TTL)


async def verify_otp(email: str, code: str) -> bool:
    r = get_redis()
    key = OTP_PREFIX + email.lower()
    stored = await r.get(key)
    if not stored or stored != code:
        return False
    await r.delete(key)
    return True


_IS_DEV = (
    not SMTP_USER
    or "your_email" in SMTP_USER
    or os.environ.get("DEV_MODE") == "true"
)


async def send_otp_email(email: str, code: str) -> None:
    if _IS_DEV:
        logger.info("[DEV] OTP for %s: %s", email, code)
        return

    html = f"""
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
                max-width:480px;margin:0 auto;padding:40px 24px;">
      <h2 style="font-size:24px;font-weight:700;color:#111;margin-bottom:8px;">
        Ваш код входа
      </h2>
      <p style="color:#666;margin-bottom:32px;">
        Введите этот код на сайте Таска. Код действует 5 минут.
      </p>
      <div style="background:#F7F7F7;border-radius:16px;padding:24px;
                  text-align:center;margin-bottom:32px;">
        <span style="font-size:40px;font-weight:700;letter-spacing:12px;color:#111;">
          {code}
        </span>
      </div>
      <p style="color:#999;font-size:13px;">
        Если вы не запрашивали этот код — просто проигнорируйте это письмо.
      </p>
    </div>
    """

    msg = MIMEText(html, "html", "utf-8")
    msg["Subject"] = "Код входа в Таска"
    msg["From"] = SMTP_FROM
    msg["To"] = email

    await aiosmtplib.send(
        msg,
        hostname=SMTP_HOST,
        port=SMTP_PORT,
        username=SMTP_USER,
        password=SMTP_PASS,
        start_tls=True,
    )
