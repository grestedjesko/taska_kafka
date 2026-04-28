import os

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File

from ..s3 import upload_file
from shared.auth import get_current_user

router = APIRouter(prefix="/listings", tags=["upload"])

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png":  ".png",
    "image/webp": ".webp",
    "image/gif":  ".gif",
}

MAX_SIZE = int(os.environ.get("UPLOAD_MAX_BYTES", 10 * 1024 * 1024))  # 10 MB


@router.post("/upload", status_code=201)
async def upload_image(
    file: UploadFile = File(...),
    _user=Depends(get_current_user),
):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_CONTENT_TYPES)}",
        )

    data = await file.read()
    if len(data) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 10 MB)")

    ext = ALLOWED_CONTENT_TYPES[file.content_type]
    url = await upload_file(data, file.content_type, ext)
    return {"url": url}
