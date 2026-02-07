from sqlalchemy import Column, Integer, String, Date
from database import Base

class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)
    
    full_name = Column(String)
    dob = Column(Date)
    gender = Column(String)
    age = Column(Integer)
    
    # 🔒 Encrypted Fields (Store the unreadable cipher text)
    email = Column(String) 
    mobile_number = Column(String)
    passport_number = Column(String)
    whatsapp_number = Column(String)
    
    # 🔍 Hash Fields (Used ONLY for checking duplicates)
    email_hash = Column(String, unique=True, index=True)
    passport_hash = Column(String, unique=True, index=True)
    whatsapp_hash = Column(String, index=True)
    mobile_hash = Column(String, index=True)

    # Standard Fields
    mobile_code = Column(String)
    whatsapp_code = Column(String, nullable=True)
    whatsapp_number = Column(String, nullable=True)

    sibirarthi_category = Column(String)
    selected_pranth = Column(String)
    selected_country = Column(String)
    current_responsibility = Column(String, nullable=True)

    date_of_issue = Column(Date, nullable=True)
    date_of_expiry = Column(Date, nullable=True)
    place_of_issue = Column(String, nullable=True)
    visa_required = Column(String, default="No")

    passport_file_path = Column(String, nullable=True)