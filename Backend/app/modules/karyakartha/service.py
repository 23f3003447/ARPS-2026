from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import date

from app.modules.karyakartha.models import Karyakartha
from app.modules.registration.models import Participant
from app.modules.karyakartha.schemas import KaryakarthaCreate


def create_karyakartha(db: Session, data: KaryakarthaCreate):

    # 🔴 GLOBAL EMAIL CHECK
    if db.query(Karyakartha).filter(Karyakartha.email == data.email).first() or \
       db.query(Participant).filter(Participant.email == data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # 🔴 GLOBAL MOBILE CHECK
    if db.query(Karyakartha).filter(Karyakartha.mobile_number == data.mobile_number).first() or \
       db.query(Participant).filter(Participant.mobile_number == data.mobile_number).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mobile number already registered"
        )

    # Age validation
    today = date.today()
    age = today.year - data.date_of_birth.year - (
        (today.month, today.day) < (data.date_of_birth.month, data.date_of_birth.day)
    )
    if age < 18:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Karyakartha must be at least 18 years old"
        )

    karyakartha = Karyakartha(**data.dict())

    db.add(karyakartha)
    db.commit()
    db.refresh(karyakartha)

    return karyakartha
