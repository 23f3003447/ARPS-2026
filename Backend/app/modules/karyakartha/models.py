from sqlalchemy import Column, String, Date
from app.shared.models import BaseModel

class Karyakartha(BaseModel):
    __tablename__ = "karyakarthas"

    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    gender = Column(String(10), nullable=False)
    mobile_number = Column(String(20), unique=True, nullable=False)

    pranth = Column(String(100), nullable=False)
    department = Column(String(100), nullable=False)

    date_of_birth = Column(Date, nullable=False)
