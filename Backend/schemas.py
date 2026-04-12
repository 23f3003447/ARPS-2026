from pydantic import BaseModel, EmailStr
from typing import List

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

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class VolunteerApproveRequest(BaseModel):
    team_name: str

class ParticipantAccessUpdate(BaseModel):
    user_id: int
    pranth_viewer: bool
    arab_viewer: bool

class BulkParticipantAccessUpdate(BaseModel):
    updates: List[ParticipantAccessUpdate]
