from fastapi import Request, HTTPException, status, Depends
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import decode_access_token
from app.modules.registration.models import Participant
from app.modules.karyakartha.models import Karyakartha


# 🔹 DB dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# 🔹 Get current user from cookie
def get_current_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get("session")

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )

    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid session"
        )

    user_id = payload.get("sub")
    role = payload.get("role")

    if role == "participant":
        user = db.query(Participant).filter(Participant.id == int(user_id)).first()
    elif role == "karyakartha":
        user = db.query(Karyakartha).filter(Karyakartha.id == int(user_id)).first()
    else:
        user = None

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )

    return {"user": user, "role": role}


# 🔹 Role guard
def require_role(required_role: str):
    def role_checker(current=Depends(get_current_user)):
        if current["role"] != required_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not allowed to access this resource"
            )
        return current
    return role_checker
