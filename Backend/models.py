from sqlalchemy import Column, Integer, String, Date
from database import Base

class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)
    
    # Personal Details
    full_name = Column(String, index=True)
    dob = Column(Date)
    gender = Column(String)
    age = Column(Integer)
    email = Column(String, unique=True, index=True)
    
    # Contact Info
    mobile_code = Column(String)
    mobile_number = Column(String)
    whatsapp_code = Column(String, nullable=True)
    whatsapp_number = Column(String, nullable=True)

    # Region & Logic
    sibirarthi_category = Column(String)
    selected_pranth = Column(String)
    selected_country = Column(String)
    current_responsibility = Column(String, nullable=True)

    # Passport Details
    passport_number = Column(String, unique=True, index=True)
    date_of_issue = Column(Date, nullable=True)
    date_of_expiry = Column(Date, nullable=True)
    place_of_issue = Column(String, nullable=True)
    visa_required = Column(String, default="No")