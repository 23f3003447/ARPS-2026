from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey, DateTime, Enum, CheckConstraint
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
from datetime import datetime
from zoneinfo import ZoneInfo

OMAN_TZ = ZoneInfo("Asia/Muscat")

def oman_time():
    return datetime.now(OMAN_TZ)

# =========================
# USER
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(200))
    mobile_code = Column(String(10))
    

    whatsapp_code = Column(String(10))
    
    badge_id = Column(String, unique=True, nullable=True)
    
    password = Column(String)

    email = Column(Text)  # encrypted
    email_hash = Column(String, unique=True, index=True)

    mobile_number = Column(Text)
    mobile_hash = Column(String, unique=True)

    whatsapp_number = Column(Text)
    whatsapp_hash = Column(String, unique=True)
    is_blacklisted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    # relationships
    participant = relationship("Participant", back_populates="user", uselist=False)
    volunteer = relationship("Volunteer", back_populates="user", uselist=False)


# =========================
# PARTICIPANT
# =========================

class Participant(Base):
    __tablename__ = "participant"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"))

    participant_category_id = Column(Integer, ForeignKey("participant_category.id"))
    photo_path = Column(Text)

    dob = Column(Date)
    gender = Column(String(20))
    permanent_address = Column(String(500))

    current_responsibility = Column(String(200))

    emergency_contact_name = Column(Text, nullable=True)
    emergency_relation = Column(Text, nullable=True)
    emergency_contact_number = Column(Text, nullable=True)

    accompanying_person = Column(Boolean, default=False)
    pranth_viewer = Column(Boolean, default=False)
    arab_viewer = Column(Boolean, default=False)

    has_food_preference = Column(Boolean, nullable=True)
    food_preferences = Column(Text, nullable=True)
    medical_notes = Column(Text, nullable=True)



    visa_required = Column(Boolean, nullable=True)

    pranth_id = Column(Integer, ForeignKey("pranth.id"))
    country_id = Column(Integer, ForeignKey("country.id"))

    approval_status = Column(Enum("Pending", "Approved", "Rejected", name="participant_status"), default="Pending")
    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    # relationships
    user = relationship("User", back_populates="participant")
    category = relationship("ParticipantCategory")
    pranth = relationship("Pranth")
    country = relationship("Country")

    passport = relationship("PassportDetails", back_populates="participant", uselist=False)
    visa = relationship("VisaDetails", back_populates="participant", uselist=False)
    accompanying = relationship("Accompanying", back_populates="participant")
    
    def accompanying_shared_details(self):
        return {
        "participant_id": self.id,
        "participant_category_id": self.participant_category_id,
        "country_id": self.country_id,
        "pranth_id": self.pranth_id,
        "permanent_address": self.permanent_address,
        "current_responsibility": self.current_responsibility,
        "visa_required": self.visa_required,
        "parent_approval_status": self.approval_status,
    }

# =========================
# VOLUNTEER
# =========================

class Volunteer(Base):
    __tablename__ = "volunteer"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"))

    team_id = Column(Integer, ForeignKey("team.id"))

    photo_path = Column(Text)
    approval_status = Column(Enum("Pending", "Approved", "Rejected", name="volunteer_status"), default="Pending")

    vibhag_id = Column(Integer, ForeignKey("vibhag.id"))
    bhag_id = Column(Integer, ForeignKey("bhag.id"))

    yoga = Column(String(50))


    role_id = Column(Integer, ForeignKey("role.id"))
    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    # relationships
    user = relationship("User", back_populates="volunteer")
    team = relationship("Team")
    vibhag = relationship("Vibhag")
    bhag = relationship("Bhag")
    role = relationship("Role")


# =========================
# PASSPORT DETAILS
# =========================

class PassportDetails(Base):
    __tablename__ = "passport_details"

    id = Column(Integer, primary_key=True, index=True)

    participant_id = Column(
        Integer, ForeignKey("participant.id")
    )

    passport_number = Column(Text)  # encrypted
    passport_hash = Column(String, unique=True)

    date_of_issue = Column(Date, nullable=True)
    date_of_expiry = Column(Date, nullable=True)
    place_of_issue = Column(String(100), nullable=True)
    file_path = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True),default=oman_time)
    updated_at = Column(DateTime(timezone=True),default=oman_time,onupdate=oman_time)

    # relationships
    participant = relationship("Participant",back_populates="passport")

# =========================
# ACCOMPANYING
# =========================

class Accompanying(Base):
    __tablename__ = "accompanying"

    id = Column(Integer, primary_key=True, index=True)

    participant_id = Column(Integer,ForeignKey("participant.id"),nullable=False,index=True)
    full_name = Column(String(200))
    dob = Column(Date)
    gender = Column(String(20))

    photo_path = Column(Text)

    medical_notes = Column(Text)
    food_preference = Column(String(200))
    remarks = Column(Text)

    badge_id = Column(String, unique=True)
    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    # relationships
    participant = relationship("Participant", back_populates="accompanying")
    passport = relationship(
    "AccompanyingPassportDetails",
    back_populates="accompanying",
    uselist=False,
    foreign_keys="AccompanyingPassportDetails.accompanying_id"
)
    visa = relationship("AccompanyingVisaDetails", back_populates="accompanying", uselist=False)  # ✅ NEW

class AccompanyingPassportDetails(Base):
    __tablename__ = "accompanying_passport_details"

    id = Column(Integer, primary_key=True, index=True)

    accompanying_id = Column(Integer, ForeignKey("accompanying.id"))

    passport_number = Column(Text)
    passport_hash = Column(String, unique=True)

    date_of_issue = Column(Date)
    date_of_expiry = Column(Date)
    place_of_issue = Column(String(100))

    file_path = Column(Text)

    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    accompanying = relationship(
    "Accompanying",
    back_populates="passport",
    foreign_keys=[accompanying_id]
)


class AccompanyingVisaDetails(Base):
    __tablename__ = "accompanying_visa_details"

    id = Column(Integer, primary_key=True, index=True)

    accompanying_id = Column(Integer, ForeignKey("accompanying.id"))
    visa_status = Column(String)
    file_path = Column(Text)
    agency = Column(String)
    locality = Column(String)

    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

    # relationship
    accompanying = relationship("Accompanying", back_populates="visa")

# =========================
# VISA REQUIRED PARTICIPANTS
# =========================

class VisaDetails(Base):
    __tablename__ = "visa_details"

    id = Column(Integer, primary_key=True)
    participant_id = Column(Integer, ForeignKey("participant.id"))
    # assigned_to = Column(Integer, ForeignKey("volunteer.id"), nullable=True)

    visa_status = Column(String)
    file_path = Column(String)

    agency = Column(String)
    locality = Column(String)

    participant = relationship("Participant")
    # volunteer = relationship("Volunteer")
    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(DateTime(timezone=True), default=oman_time, onupdate=oman_time)

class VisaParticipantAssignment(Base):
    __tablename__ = "visa_participant_assignment"

    id = Column(Integer, primary_key=True, index=True)

    participant_id = Column(Integer, ForeignKey("participant.id"))
    volunteer_id = Column(Integer, ForeignKey("volunteer.id"))

    created_at = Column(DateTime(timezone=True), default=oman_time)

    participant = relationship("Participant")
    volunteer = relationship("Volunteer")


class VisaAccompanyingAssignment(Base):
    __tablename__ = "visa_accompanying_assignment"

    id = Column(Integer, primary_key=True, index=True)

    accompanying_id = Column(Integer, ForeignKey("accompanying.id"))
    volunteer_id = Column(Integer, ForeignKey("volunteer.id"))

    created_at = Column(DateTime(timezone=True), default=oman_time)

    accompanying = relationship("Accompanying")
    volunteer = relationship("Volunteer")
# =========================
# MASTER TABLES
# =========================

class Bhag(Base):
    __tablename__ = "bhag"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))

    vibhag_id = Column(Integer, ForeignKey("vibhag.id"))
    is_active = Column(Boolean, default=True, nullable=False)
    vibhag = relationship("Vibhag")


class Vibhag(Base):
    __tablename__ = "vibhag"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    is_active = Column(Boolean, default=True, nullable=False)


class ParticipantCategory(Base):
    __tablename__ = "participant_category"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    badge_code = Column(String(2),unique=True,nullable=False)
    requires_region = Column(Boolean,default=True,nullable=False)
    is_active = Column(Boolean,default=True,nullable=False)


class Role(Base):
    __tablename__ = "role"

    id = Column(Integer, primary_key=True, index=True)
    role_name = Column(String(100))


class Country(Base):
    __tablename__ = "country"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    is_active = Column(Boolean, default=True, nullable=False)


class Team(Base):
    __tablename__ = "team"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))


class Pranth(Base):
    __tablename__ = "pranth"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))

    country_id = Column(Integer, ForeignKey("country.id"))
    is_active = Column(Boolean, default=True, nullable=False)
    country = relationship("Country")


class BadgeCounter(Base):
    __tablename__ = "badge_counter"

    id = Column(Integer, primary_key=True, index=True)

    entity_type = Column(String(50), unique=True, nullable=False)
    # values:
    # "main" → participant + volunteer
    # "accompanying" → separate

    last_number = Column(Integer, default=0, nullable=False)

class Accommodation(Base):
    __tablename__ = "accommodation"

    id = Column(Integer, primary_key=True, index=True)

    owner_name = Column(String(200), nullable=False)
    owner_contact = Column(String(20), nullable=False)
    owner_whatsapp = Column(String(20), nullable=False)
    owner_email = Column(String(200), nullable=False)

    owner_staying = Column(Boolean, default=False)

    floor_no = Column(Integer)
    lift_available = Column(Boolean)

    locality = Column(String(200))

    address = Column(Text, nullable=False)
    google_map_link = Column(Text, nullable=False)

    # distance_km = Column(Integer)
    # travel_time_normal = Column(Integer)
    # travel_time_peak = Column(Integer)

    wifi_available = Column(Boolean, default=False)
    # wifi_shareable = Column(Boolean)
    # wifi_speed = Column(Integer)
    # network_quality = Column(Enum("Poor", "Average", "Good"))

    priority = Column(Integer)

    coordinator_id = Column(Integer, ForeignKey("volunteer.id"))

    created_at = Column(DateTime(timezone=True), default=oman_time)

    # relationships
    coordinator = relationship("Volunteer")
    details = relationship("AccommodationDetails", back_populates="accommodation", uselist=False)
    capacity = relationship("AccommodationCapacity", back_populates="accommodation", uselist=False)
    transport = relationship("AccommodationTransport", back_populates="accommodation", uselist=False)

class AccommodationDetails(Base):
    __tablename__ = "accommodation_details"

    id = Column(Integer, primary_key=True)

    accommodation_id = Column(Integer, ForeignKey("accommodation.id"))

    type = Column(String(50))

    suitable_for = Column(String(50))

    family_present = Column(Boolean)
    bachelor_allowed = Column(Boolean)
    # separate_family_space = Column(Boolean)

    vegetarian_only = Column(Boolean, default=True)

    accommodation = relationship("Accommodation", back_populates="details")

class AccommodationCapacity(Base):
    __tablename__ = "accommodation_capacity"

    id = Column(Integer, primary_key=True)

    accommodation_id = Column(Integer, ForeignKey("accommodation.id"))

    total_beds = Column(Integer, nullable=False)
    available_beds = Column(Integer, nullable=False)

    available_from = Column(Date)
    available_to = Column(Date)

    stay_type = Column(String(20))

    accommodation = relationship("Accommodation", back_populates="capacity")

class AccommodationTransport(Base):
    __tablename__ = "accommodation_transport"

    id = Column(Integer, primary_key=True)

    accommodation_id = Column(Integer, ForeignKey("accommodation.id"))

    has_vehicle = Column(Boolean)
    vehicle_available_for_event = Column(Boolean)

    suitable_for_karyakarthas = Column(Boolean)
    suitable_for_adhikaries = Column(Boolean)

    seating_capacity = Column(Integer)

    accommodation = relationship("Accommodation", back_populates="transport")

class ShowFlow(Base):
    __tablename__ = "show_flow"

    id = Column(Integer, primary_key=True, index=True)

    day = Column(String(20), nullable=False)

    column1 = Column(Text, nullable=True)
    column2 = Column(Text, nullable=True)
    column3 = Column(Text, nullable=True)
    column4 = Column(Text, nullable=True)
    column5 = Column(Text, nullable=True)

    row_order = Column(Integer, default=0)

    created_at = Column(DateTime(timezone=True), default=oman_time)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

class SystemUpdates(Base):
    __tablename__ = "system_updates"

    id = Column(Integer, primary_key=True, index=True)

    # Announcement
    announcement_title = Column(Text, nullable=True)
    announcement_content = Column(Text, nullable=True)

    # Meet
    google_meet_link = Column(Text, nullable=True)
    meet_date = Column(String(50), nullable=True)
    meet_time = Column(String(50), nullable=True)

    # Agenda
    agenda_title = Column(Text, nullable=True)
    agenda_content = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=oman_time)

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    admin_user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    action_type = Column(String(100), nullable=False)

    module = Column(String(100), nullable=False)

    description = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=oman_time
    )

    updated_at = Column(
    DateTime(timezone=True),
    default=oman_time,
    onupdate=oman_time
    )

    admin = relationship("User")


class CountryCode(Base):
    __tablename__ = "country_code"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    country_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    dial_code = Column(
        String(10),
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=oman_time
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=oman_time,
        onupdate=oman_time
    )


class RegistrationSettings(Base):
    __tablename__ = "registration_settings"

    __table_args__ = (
        CheckConstraint(
            "id = 1",
            name="single_registration_settings"
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
        default=1,
        autoincrement=False
    )

    master_country_id = Column(
        Integer,
        ForeignKey("country.id"),
        nullable=False
    )

    updated_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=oman_time,
        onupdate=oman_time
    )

    master_country = relationship("Country")

    updated_by_user = relationship("User")


class VisaIssue(Base):
    __tablename__ = "visa_issues"

    id = Column(Integer, primary_key=True, index=True)

    # Parent participant
    participant_id = Column(
        Integer,
        ForeignKey("participant.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # NULL for primary participant issues
    accompanying_id = Column(
        Integer,
        ForeignKey("accompanying.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )

    applicant_name = Column(String(200), nullable=False)

    subject = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)

    status = Column(
        String(30),
        nullable=False,
        default="Open",
        index=True
    )

    # Who raised the issue
    raised_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    raised_by_name = Column(String(200))

    # Who resolved the issue
    resolved_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    resolved_by_name = Column(String(200))

    # Document reupload tracking
    photo_reuploaded_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    passport_reuploaded_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    resolved_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=oman_time
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=oman_time,
        onupdate=oman_time
    )

    __table_args__ = (
        CheckConstraint(
            "status IN ('Open', 'Under Review', 'Resolved')",
            name="ck_visa_issue_status"
        ),
    )
    documents = relationship(
    "VisaIssueDocument",
    back_populates="issue",
    cascade="all, delete-orphan",
    passive_deletes=True
)

class VisaIssueDocument(Base):
    __tablename__ = "visa_issue_documents"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    issue_id = Column(
        Integer,
        ForeignKey("visa_issues.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # photo or passport
    document_type = Column(
        String(20),
        nullable=False
    )

    # Separate private file path
    file_path = Column(
        Text,
        nullable=False,
        unique=True
    )

    uploaded_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    uploaded_at = Column(
        DateTime(timezone=True),
        default=oman_time,
        nullable=False
    )

    issue = relationship(
        "VisaIssue",
        back_populates="documents"
    )

    __table_args__ = (
        CheckConstraint(
            "document_type IN ('photo', 'passport')",
            name="ck_visa_issue_document_type"
        ),
    )