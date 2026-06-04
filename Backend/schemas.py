from pydantic import BaseModel, EmailStr
from typing import List, Optional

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

class ShowFlowRow(BaseModel):
    id: Optional[int] = None

    column1: Optional[str] = None
    column2: Optional[str] = None
    column3: Optional[str] = None
    column4: Optional[str] = None
    column5: Optional[str] = None


class ShowFlowPayload(BaseModel):
    rows: List[ShowFlowRow]

class AnnouncementSchema(BaseModel):
    announcement_title: str
    announcement_content: str

class MeetSchema(BaseModel):
    google_meet_link: Optional[str] = None
    meet_date: Optional[str] = None
    meet_time: Optional[str] = None

class AgendaSchema(BaseModel):
    agenda_title: str
    agenda_content: str

class BulkMailSchema(BaseModel):

    subject: str
    message: str

    target: str = "participants"
