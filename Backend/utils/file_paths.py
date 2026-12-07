
import os

BASE_UPLOAD_DIR = "uploads"
PRIVATE_UPLOAD_DIR = "private_uploads"


def get_upload_path(user_type: str, file_type: str):
    """
    user_type: participant | accompanying | volunteer
    file_type: visas | passports | photos
    """

    # Keep participant passports private
    if user_type == "participant" and file_type == "passports":
        base_dir = PRIVATE_UPLOAD_DIR
    else:
        base_dir = BASE_UPLOAD_DIR

    path = os.path.join(
        base_dir,
        user_type,
        file_type
    )

    os.makedirs(path, exist_ok=True)

    return path
