from fastapi import Response, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.modules.registration.models import Participant


def login_user(email: str, db: Session, response: Response):
    participant = db.query(Participant).filter(
        Participant.email == email
    ).first()

    if not participant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not registered"
        )

    token = create_access_token(
        data={"sub": str(participant.id)}
    )

    # 🍪 Set HttpOnly cookie
    response.set_cookie(
        key="session",
        value=token,
        httponly=True,
        samesite="lax",
        secure=False  # True in production (HTTPS)
    )

    return {"message": "Login successful"}
