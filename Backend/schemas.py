from pydantic import BaseModel, EmailStr, Field, StrictBool, ConfigDict, field_validator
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

class AdminCreateRequest(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=200
    )

    email: EmailStr

    mobile_code: str = Field(
        default="+968",
        pattern=r"^\+\d{1,4}$"
    )

    mobile_number: str = Field(
        pattern=r"^\d{7,15}$"
    )

    whatsapp_code: str = Field(
        default="+968",
        pattern=r"^\+\d{1,4}$"
    )

    whatsapp_number: str = Field(
        pattern=r"^\d{7,15}$"
    )

    password: str = Field(
        min_length=12,
        max_length=72
    )
class AdminStatusUpdate(BaseModel):
    is_active: StrictBool


# ==========================================
# MASTER DATA MANAGEMENT SCHEMAS
# ==========================================

class MasterDataBase(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )


# ==========================================
# 1. COUNTRY
# ==========================================

class CountryCreateRequest(MasterDataBase):

    name: str = Field(
        min_length=2,
        max_length=100
    )


class CountryUpdateRequest(CountryCreateRequest):
    pass


# ==========================================
# 2. PRANTH
# ==========================================

class PranthCreateRequest(MasterDataBase):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    country_id: int = Field(gt=0)


class PranthUpdateRequest(PranthCreateRequest):
    pass


# ==========================================
# 3. VIBHAG
# ==========================================

class VibhagCreateRequest(MasterDataBase):

    name: str = Field(
        min_length=2,
        max_length=100
    )


class VibhagUpdateRequest(VibhagCreateRequest):
    pass


# ==========================================
# 4. BHAG
# ==========================================

class BhagCreateRequest(MasterDataBase):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    vibhag_id: int = Field(gt=0)


class BhagUpdateRequest(BhagCreateRequest):
    pass


# ==========================================
# 5. COUNTRY CALLING CODE
# ==========================================

class CountryCodeCreateRequest(MasterDataBase):

    country_name: str = Field(
        min_length=2,
        max_length=100
    )

    dial_code: str = Field(
        pattern=r"^\+[1-9]\d{0,2}$"
    )


class CountryCodeUpdateRequest(
    CountryCodeCreateRequest
):
    pass


# ==========================================
# 6. PARTICIPANT CATEGORY
# ==========================================


# ==========================================
# PARTICIPANT CATEGORY
# ==========================================

class ParticipantCategoryCreateRequest(
    MasterDataBase
):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    badge_code: str = Field(
        min_length=2,
        max_length=2,
        pattern=r"^[A-Z]{2}$"
    )

    requires_region: StrictBool = True

    @field_validator("badge_code", mode="before")
    @classmethod
    def normalize_badge_code(cls, value):

        if isinstance(value, str):

            return value.strip().upper()

        return value


class ParticipantCategoryUpdateRequest(
    ParticipantCategoryCreateRequest
):
    pass



# ==========================================
# 7. ACTIVATE / DEACTIVATE MASTER DATA
# ==========================================

class MasterDataStatusUpdate(MasterDataBase):

    is_active: StrictBool


# ==========================================
# 8. MASTER COUNTRY CONFIGURATION
# ==========================================

class MasterCountryUpdateRequest(MasterDataBase):

    master_country_id: int = Field(gt=0)

class VisaRequirementUpdate(BaseModel):
    visa_required: StrictBool

from typing import Literal


class VisaIssueCreate(BaseModel):

    application_type: Literal[
        "participant",
        "accompanying"
    ]

    application_id: int = Field(gt=0)

    subject: str = Field(
        min_length=3,
        max_length=150
    )

    message: str = Field(
        min_length=5,
        max_length=5000
    )