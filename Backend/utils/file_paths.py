
from pathlib import Path

# ==========================================
# CENTRALIZED PRIVATE STORAGE
# ==========================================

BACKEND_DIR = Path(__file__).resolve().parent.parent

PRIVATE_UPLOAD_DIR = "private_uploads"

BASE_UPLOAD_DIR = PRIVATE_UPLOAD_DIR

UPLOAD_ROOT = BACKEND_DIR / PRIVATE_UPLOAD_DIR


# ==========================================
# ALLOWED DIRECTORY TYPES
# ==========================================

ALLOWED_USER_TYPES = {
    "participant",
    "volunteer",
    "accompanying",
    "visa_issues"
}

ALLOWED_FILE_TYPES = {
    "photos",
    "passports",
    "visas"
}


# ==========================================
# GET UPLOAD DIRECTORY
# ==========================================

def get_upload_path(
    user_type: str,
    file_type: str
):

    if user_type not in ALLOWED_USER_TYPES:

        raise ValueError(
            "Invalid upload user type"
        )

    if file_type not in ALLOWED_FILE_TYPES:

        raise ValueError(
            "Invalid upload file type"
        )

    folder = (
        UPLOAD_ROOT
        / user_type
        / file_type
    )

    folder.mkdir(
        parents=True,
        exist_ok=True
    )

    return folder.relative_to(
        BACKEND_DIR
    ).as_posix()


# ==========================================
# RESOLVE PRIVATE FILE PATH
# ==========================================

def resolve_upload_path(path: str):

    file_path = (
        BACKEND_DIR / path
    ).resolve()

    if not file_path.is_relative_to(
        UPLOAD_ROOT.resolve()
    ):

        raise ValueError(
            "Invalid private file path"
        )

    return file_path
