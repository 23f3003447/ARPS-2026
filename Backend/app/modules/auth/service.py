from fastapi import Response, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.modules.karyakartha.models import Karyakartha
from app.modules.registration.models import Participant


def login_user(email: str, password: str, db: Session, response: Response):

    # 🔹 1. Check Karyakartha first
    karyakartha = db.query(Karyakartha).filter(
        Karyakartha.email == email
    ).first()

    if karyakartha:
        if karyakartha.mobile_number != password:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid mobile number"
            )

        token = create_access_token(
            data={"sub": str(karyakartha.id), "role": "karyakartha"}
        )

        response.set_cookie(
            key="session",
            value=token,
            httponly=True,
            samesite="lax",
            secure=False
        )

        return {"message": "Karyakartha login successful"}

    # 🔹 2. Check Participant only if not found in karyakartha
    participant = db.query(Participant).filter(
        Participant.email == email
    ).first()

    if participant:
        if participant.passport_number != password:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid passport number"
            )

        token = create_access_token(
            data={"sub": str(participant.id), "role": "participant"}
        )

        response.set_cookie(
            key="session",
            value=token,
            httponly=True,
            samesite="lax",
            secure=False
        )

        return {"message": "Participant login successful"}

    # 🔹 3. Email not found anywhere
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Email not registered"
    )
