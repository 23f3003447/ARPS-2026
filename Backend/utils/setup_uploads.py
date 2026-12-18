
from pathlib import Path
import shutil

from utils.file_paths import (
    BACKEND_DIR,
    UPLOAD_ROOT,
    ALLOWED_USER_TYPES,
    ALLOWED_FILE_TYPES,
    get_upload_path,
    resolve_upload_path
)


def setup_uploads():

    # ==========================================
    # CREATE PRIVATE STORAGE ROOT
    # ==========================================

    UPLOAD_ROOT.mkdir(
        parents=True,
        exist_ok=True
    )

    # ==========================================
    # CREATE ALL REQUIRED DIRECTORIES
    # ==========================================

    for user_type in sorted(ALLOWED_USER_TYPES):

        for file_type in sorted(ALLOWED_FILE_TYPES):

            get_upload_path(
                user_type,
                file_type
            )

    # ==========================================
    # COPY DEFAULT PROFILE PHOTOS
    # ==========================================

    default_photos = [

        "visa_lead_photo.jpg",

        "admin1_photo.jpg",

        "admin2_photo.jpg"
    ]

    volunteer_photo_dir = resolve_upload_path(

        get_upload_path(
            "volunteer",
            "photos"
        )
    )

    for filename in default_photos:

        source = (
            BACKEND_DIR
            / "static"
            / filename
        )

        destination = (
            volunteer_photo_dir
            / filename
        )

        if source.is_file() and not destination.exists():

            shutil.copy2(
                source,
                destination
            )

    print(
        "Private upload storage initialized successfully"
    )
