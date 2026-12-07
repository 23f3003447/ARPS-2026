
import os
import shutil
import uuid
import magic

from fastapi import UploadFile, HTTPException
from utils.file_paths import get_upload_path
from file_validator import (
    validate_file,
    ALLOWED_DOCUMENT_TYPES
)

MIME_EXTENSIONS = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
}


async def save_file(
    file: UploadFile,
    user_type: str,
    file_type: str
):
    if not file:
        return None

    folder = get_upload_path(user_type, file_type)

    # Secure participant passport handling
    if user_type == "participant" and file_type == "passports":

        await validate_file(
            file,
            ALLOWED_DOCUMENT_TYPES
        )

        header = await file.read(2048)
        await file.seek(0)

        mime = magic.from_buffer(header, mime=True)
        ext = MIME_EXTENSIONS.get(mime)

        if not ext:
            raise HTTPException(
                status_code=400,
                detail="Unsupported passport file type"
            )

    else:
        # Preserve existing behavior for other modules
        ext = os.path.splitext(file.filename or "")[1]

    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(folder, filename)

    await file.seek(0)

    try:
        with open(file_path, "xb") as buffer:
            shutil.copyfileobj(file.file, buffer)

    except Exception:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise

    return file_path.replace("\\", "/")
