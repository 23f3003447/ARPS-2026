
import magic

from fastapi import UploadFile, HTTPException

MAX_FILE_SIZE = 2 * 1024 * 1024

ALLOWED_PHOTO_TYPES = {
    "image/jpeg",
    "image/png",
}

ALLOWED_DOCUMENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
}

ALLOWED_MIME_TYPES = ALLOWED_DOCUMENT_TYPES


async def validate_file(
    file: UploadFile,
    allowed_types=None
):
    if allowed_types is None:
        allowed_types = ALLOWED_MIME_TYPES

    if not file or not file.filename:
        raise HTTPException(
            status_code=400,
            detail="File is required"
        )

    # Check file size
    await file.seek(0)
    file.file.seek(0, 2)
    file_size = file.file.tell()
    await file.seek(0)

    if file_size == 0:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File too large. Maximum size is 2MB"
        )

    # Validate actual file content
    header = await file.read(2048)
    await file.seek(0)

    mime = magic.from_buffer(header, mime=True)

    if mime not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type: {mime}"
        )

    return True
