
import uuid
import shutil
import magic

from fastapi import (
    UploadFile,
    HTTPException
)

from utils.file_paths import (
    get_upload_path,
    resolve_upload_path
)

from file_validator import (
    validate_file,
    ALLOWED_PHOTO_TYPES,
    ALLOWED_DOCUMENT_TYPES
)


# ==========================================
# MIME TYPE TO EXTENSION
# ==========================================

MIME_EXTENSIONS = {

    "application/pdf": ".pdf",

    "image/jpeg": ".jpg",

    "image/png": ".png"
}


# ==========================================
# CENTRALIZED FILE SAVING
# ==========================================

async def save_file(

    file: UploadFile,

    user_type: str,

    file_type: str
):

    if not file:

        return None

    # ==========================================
    # VALIDATE FILE TYPE
    # ==========================================

    if file_type == "photos":

        allowed_types = ALLOWED_PHOTO_TYPES

    elif file_type in {"passports", "visas"}:

        allowed_types = ALLOWED_DOCUMENT_TYPES

    else:

        raise HTTPException(

            status_code=400,

            detail="Invalid file category"
        )

    # ==========================================
    # VALIDATE SIZE AND CONTENT
    # ==========================================

    await validate_file(
        file,
        allowed_types
    )

    # ==========================================
    # DETECT ACTUAL MIME TYPE
    # ==========================================

    await file.seek(0)

    header = await file.read(2048)

    await file.seek(0)

    mime = magic.from_buffer(
        header,
        mime=True
    )

    extension = MIME_EXTENSIONS.get(mime)

    if not extension:

        raise HTTPException(

            status_code=400,

            detail="Unsupported file type"
        )

    # ==========================================
    # GET PRIVATE STORAGE DIRECTORY
    # ==========================================

    folder = get_upload_path(
        user_type,
        file_type
    )

    # ==========================================
    # GENERATE UNIQUE FILE NAME
    # ==========================================

    filename = (
        f"{uuid.uuid4().hex}{extension}"
    )

    relative_path = (
        f"{folder}/{filename}"
    )

    absolute_path = resolve_upload_path(
        relative_path
    )

    # ==========================================
    # SAVE FILE
    # ==========================================

    await file.seek(0)

    created = False

    try:

        with absolute_path.open("xb") as buffer:

            created = True

            shutil.copyfileobj(
                file.file,
                buffer
            )

    except Exception:

        if created:

            absolute_path.unlink(
                missing_ok=True
            )

        raise

    # ==========================================
    # RETURN DATABASE STORAGE PATH
    # ==========================================

    return relative_path
