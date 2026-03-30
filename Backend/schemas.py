from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    message: str
    userId: int
    name: str
    role: str
    team: str | None
    display_role: str



# schemas.py

from pydantic import BaseModel, EmailStr

class ForgotPasswordRequest(BaseModel):
    email: EmailStr



# schemas.py

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    
from pydantic import BaseModel

class VolunteerApproveRequest(BaseModel):
    team_name: str