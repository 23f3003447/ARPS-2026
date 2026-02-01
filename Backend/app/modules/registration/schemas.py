from pydantic import BaseModel, EmailStr
from datetime import date

class ParticipantCreate(BaseModel):
    full_name: str
    gender: str
    date_of_birth: date
    email: EmailStr
    mobile_number: str
    passport_number: str 

