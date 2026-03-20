# utils/security.py

import os
import hashlib
from passlib.context import CryptContext
from cryptography.fernet import Fernet
from dotenv import load_dotenv

load_dotenv()

# =========================
# PASSWORD HASHING (bcrypt)
# =========================

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)


def hash_password(password: str) -> str:
    """
    Hash password (one-way, non-reversible)
    """
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify password during login
    """
    return pwd_context.verify(plain_password, hashed_password)


# =========================
# ENCRYPTION (Fernet - AES)
# =========================

SECRET_KEY = os.getenv("ENCRYPTION_KEY")

if not SECRET_KEY:
    raise ValueError("ENCRYPTION_KEY not set in environment")

cipher = Fernet(SECRET_KEY.encode())


def encrypt_data(data: str) -> str:
    """
    Encrypt sensitive data (mobile, whatsapp)
    """
    if data is None:
        return None
    return cipher.encrypt(data.encode()).decode()


def decrypt_data(encrypted_data: str) -> str:
    """
    Decrypt data when needed
    """
    if encrypted_data is None:
        return None
    return cipher.decrypt(encrypted_data.encode()).decode()


# =========================
# HASH FOR SEARCH (Optional)
# =========================

def hash_for_search(data: str) -> str:
    """
    Hash data for searching (e.g., mobile lookup)
    """
    if data is None:
        return None
    return hashlib.sha256(data.encode()).hexdigest()