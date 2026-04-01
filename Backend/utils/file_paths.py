import os

BASE_UPLOAD_DIR = "uploads"

def get_upload_path(user_type: str, file_type: str):
    """
    user_type: participant | accompanying | volunteer
    file_type: visas | passports | photos
    """

    path = os.path.join(BASE_UPLOAD_DIR, user_type, file_type)

    # ensure folder exists
    os.makedirs(path, exist_ok=True)

    return path