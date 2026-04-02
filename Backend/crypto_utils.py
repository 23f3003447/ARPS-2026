import os
import hashlib

from cryptography.fernet import Fernet
from dotenv import load_dotenv

load_dotenv()

key = os.getenv("ENCRYPTION_KEY")
cipher = Fernet(key)

def encrypt_data(data: str) -> str:
    """Encrypts a string."""
    if not data: return None
    return cipher.encrypt(data.encode()).decode()

def decrypt_data(data: str) -> str:
    """Decrypts a string."""
    if not data: return None
    return cipher.decrypt(data.encode()).decode()

def hash_data(data: str) -> str:
    """
    Creates a SHA-256 hash. 
    Used for searching/duplicate checks because Encryption is randomized.
    """
    if not data: return None
    return hashlib.sha256(data.encode()).hexdigest()