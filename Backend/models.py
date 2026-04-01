from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey
from sqlalchemy.orm import relationship
from database import Base
from sqlalchemy import Enum
from sqlalchemy import Column, DateTime
from datetime import datetime



# =========================
# USER
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(200))
    mobile_code = Column(String(10))
    

    whatsapp_code = Column(String(10))
    

    
    password = Column(String)

    email = Column(Text)  # encrypted
    email_hash = Column(String, unique=True, index=True)

    mobile_number = Column(Text)
    mobile_hash = Column(String, unique=True)

    whatsapp_number = Column(Text)
    whatsapp_hash = Column(String, unique=True)
    is_blacklisted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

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

    current_responsibility = Column(String(200))

    emergency_contact_number = Column(String(20))
    emergency_contact_name = Column(String(200))
    emergency_relation = Column(String(100))

    accompanying_person = Column(Boolean, default=False)

    medical_notes = Column(Text)
    food_preferences = Column(String(200))
    remarks = Column(Text)

    visa_required = Column(Boolean, default=False)

    pranth_id = Column(Integer, ForeignKey("pranth.id"))
    country_id = Column(Integer, ForeignKey("country.id"))

    badge_id = Column(String, unique=True)
    approval_status = Column(Enum("Pending", "Approved", "Rejected", name="participant_status"), default="Pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # relationships
    user = relationship("User", back_populates="participant")
    category = relationship("ParticipantCategory")
    pranth = relationship("Pranth")
    country = relationship("Country")

    passport = relationship("PassportDetails", back_populates="participant", uselist=False)
    visa = relationship("VisaDetails", back_populates="participant", uselist=False)
    accompanying = relationship("Accompanying", back_populates="participant")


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

    badge_id = Column(String, unique=True)

    role_id = Column(Integer, ForeignKey("role.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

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

    participant_id = Column(Integer, ForeignKey("participant.id"))

    passport_number = Column(Text)  # encrypted
    passport_hash = Column(String, unique=True)

    date_of_issue = Column(Date)
    date_of_expiry = Column(Date)
    place_of_issue = Column(String(100))

    file_path = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # relationships
    participant = relationship("Participant", back_populates="passport")


# =========================
# VISA DETAILS
# =========================

# class VisaDetails(Base):
#     __tablename__ = "visa_details"

#     id = Column(Integer, primary_key=True, index=True)

#     participant_id = Column(Integer, ForeignKey("participant.id"))

#     visa_number = Column(String)
#     issue_date = Column(Date)
#     expiry_date = Column(Date)


#     remarks = Column(Text)
#     created_at = Column(DateTime, default=datetime.utcnow)
#     updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

#     # relationships
#     participant = relationship("Participant", back_populates="visa")


# =========================
# ACCOMPANYING
# =========================

class Accompanying(Base):
    __tablename__ = "accompanying"

    id = Column(Integer, primary_key=True, index=True)

    participant_id = Column(Integer, ForeignKey("participant.id"))

    full_name = Column(String(200))
    dob = Column(Date)
    gender = Column(String(20))

    photo_path = Column(Text)

    medical_notes = Column(Text)
    food_preference = Column(String(200))
    remarks = Column(Text)

    badge_id = Column(String, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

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

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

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

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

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
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class VisaParticipantAssignment(Base):
    __tablename__ = "visa_participant_assignment"

    id = Column(Integer, primary_key=True, index=True)

    participant_id = Column(Integer, ForeignKey("participant.id"))
    volunteer_id = Column(Integer, ForeignKey("volunteer.id"))

    created_at = Column(DateTime, default=datetime.utcnow)

    participant = relationship("Participant")
    volunteer = relationship("Volunteer")


class VisaAccompanyingAssignment(Base):
    __tablename__ = "visa_accompanying_assignment"

    id = Column(Integer, primary_key=True, index=True)

    accompanying_id = Column(Integer, ForeignKey("accompanying.id"))
    volunteer_id = Column(Integer, ForeignKey("volunteer.id"))

    created_at = Column(DateTime, default=datetime.utcnow)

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


class Vibhag(Base):
    __tablename__ = "vibhag"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))


class ParticipantCategory(Base):
    __tablename__ = "participant_category"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))


class Role(Base):
    __tablename__ = "role"

    id = Column(Integer, primary_key=True, index=True)
    role_name = Column(String(100))


class Country(Base):
    __tablename__ = "country"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))


class Team(Base):
    __tablename__ = "team"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))


class Pranth(Base):
    __tablename__ = "pranth"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))

    country_id = Column(Integer, ForeignKey("country.id"))
