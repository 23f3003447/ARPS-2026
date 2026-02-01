from pydantic import BaseModel, EmailStr
from datetime import date

class KaryakarthaCreate(BaseModel):
    full_name: str
    email: EmailStr
    gender: str
    mobile_number: str
    pranth: str
    department: str
    date_of_birth: date
