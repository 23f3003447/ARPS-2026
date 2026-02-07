import magic  # OR 'import filetype' if you chose that lib
from fastapi import UploadFile, HTTPException

# 2MB Limit in Bytes
MAX_FILE_SIZE = 2 * 1024 * 1024 

# Allowed MIME types
ALLOWED_MIME_TYPES = [
    "application/pdf", 
    "image/jpeg", 
    "image/jpg", 
    "image/png"
]

async def validate_file(file: UploadFile):
    """
    Validates file size and real file type (Magic Numbers).
    """
    
    # --- 1. CHECK FILE SIZE ---
    # We read the file to check its size. 
    # Note: This loads the file into RAM. For very large files, we'd chunk it.
    file.file.seek(0, 2) # Move cursor to end
    file_size = file.file.tell() # Get position (size)
    await file.seek(0) # Reset cursor to start
    
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"File too large. Max size is 2MB. Your file is {file_size / 1024 / 1024:.2f}MB")

    # --- 2. CHECK REAL FILE TYPE (Magic Numbers) ---
    # We read the first 2KB (header) to identify the real file type
    header = await file.read(2048)
    await file.seek(0) # Reset cursor again so we can save it later!

    # Identify MIME type from the header bytes
    mime = magic.from_buffer(header, mime=True)

    if mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type ({mime}). Only PDF, JPG, and JPEG are allowed."
        )

    return True