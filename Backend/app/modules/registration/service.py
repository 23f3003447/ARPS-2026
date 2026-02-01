from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import date

from app.modules.registration.models import Participant
from app.modules.karyakartha.models import Karyakartha
from app.modules.registration.schemas import ParticipantCreate


def create_participant(db: Session, data: ParticipantCreate):

    # 🔴 GLOBAL EMAIL CHECK
    if db.query(Participant).filter(Participant.email == data.email).first() or \
       db.query(Karyakartha).filter(Karyakartha.email == data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # 🔴 GLOBAL MOBILE CHECK
    if db.query(Participant).filter(Participant.mobile_number == data.mobile_number).first() or \
       db.query(Karyakartha).filter(Karyakartha.mobile_number == data.mobile_number).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mobile number already registered"
        )

    # 🔴 GLOBAL PASSPORT CHECK
    if data.passport_number:
        if db.query(Participant).filter(Participant.passport_number == data.passport_number).first() or \
           db.query(Karyakartha).filter(Karyakartha.mobile_number == data.passport_number).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Passport number already registered"
            )

    # Age validation
    today = date.today()
    age = today.year - data.date_of_birth.year - (
        (today.month, today.day) < (data.date_of_birth.month, data.date_of_birth.day)
    )
    if age < 18:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Participant must be at least 18 years old"
        )

    participant = Participant(**data.dict())

    db.add(participant)
    db.commit()
    db.refresh(participant)

    return participant
