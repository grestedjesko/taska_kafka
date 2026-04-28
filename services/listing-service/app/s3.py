import os
import uuid

import aioboto3
from botocore.config import Config

S3_ACCESS_KEY = os.environ.get("BEGET_ACCESS_KEY", "")
S3_SECRET_KEY = os.environ.get("BEGET_SECRET_KEY", "")
S3_ENDPOINT   = os.environ.get("BEGET_ENDPOINT", "")
S3_BUCKET     = os.environ.get("BEGET_BUCKET", "")
S3_REGION     = os.environ.get("BEGET_REGION", "ru-1")

_session = aioboto3.Session()


async def upload_file(data: bytes, content_type: str, ext: str) -> str:
    """Upload bytes to S3 and return the public URL."""
    key = f"listings/{uuid.uuid4().hex}{ext}"

    async with _session.client(
        "s3",
        endpoint_url=S3_ENDPOINT,
        aws_access_key_id=S3_ACCESS_KEY,
        aws_secret_access_key=S3_SECRET_KEY,
        region_name=S3_REGION,
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    ) as s3:
        await s3.put_object(
            Bucket=S3_BUCKET,
            Key=key,
            Body=data,
            ContentType=content_type,
            ACL="public-read",
        )

    return f"{S3_ENDPOINT}/{S3_BUCKET}/{key}"
