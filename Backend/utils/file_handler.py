import os, shutil, uuid
from fastapi import UploadFile
from utils.file_paths import get_upload_path

async def save_file(file: UploadFile, user_type: str, file_type: str):
    if not file:
        return None

    folder = get_upload_path(user_type, file_type)

    ext = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{ext}"

    file_path = os.path.join(folder, filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return file_path.replace("\\", "/")