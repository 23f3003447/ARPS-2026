from sqlalchemy import Column, String, Date, Boolean
from app.shared.models import BaseModel

class Participant(BaseModel):
    __tablename__ = "participants"

    full_name = Column(String(150), nullable=False)
    gender = Column(String(10), nullable=False)
    date_of_birth = Column(Date, nullable=False)

    email = Column(String(150), unique=True, nullable=False)
    mobile_number = Column(String(20), unique=True, nullable=False)
    passport_number = Column(String(50), unique=True, nullable=True)