from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

from app.modules.registration.models import Participant
from app.modules.registration.schemas import ParticipantCreate


def create_participant(db: Session, data: ParticipantCreate):
    # 🔹 Check duplicate email
    email_exists = db.query(Participant).filter(
        Participant.email == data.email
    ).first()

    if email_exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # 🔹 Check duplicate mobile number
    mobile_exists = db.query(Participant).filter(
        Participant.mobile_number == data.mobile_number
    ).first()

    if mobile_exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mobile number already registered"
        )

    participant = Participant(
        full_name=data.full_name,
        gender=data.gender,
        date_of_birth=data.date_of_birth,
        email=data.email,
        mobile_number=data.mobile_number
    )

    try:
        db.add(participant)
        db.commit()
        db.refresh(participant)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate entry detected"
        )

    return participant
