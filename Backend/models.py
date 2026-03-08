from sqlalchemy import Column, Integer, String, Boolean, Date, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

# ==========================================
# 1. ROLES TABLE
# ==========================================
class Role(Base):
    __tablename__ = "roles" # [cite: 31]
    
    id = Column(Integer, primary_key=True, index=True) # [cite: 33]
    role_name = Column(String(50), unique=True, nullable=False) # [cite: 34]

    # The "relationship" tells SQLAlchemy that one Role can have many Users
    users = relationship("User", back_populates="role")

# ==========================================
# 2. GEOGRAPHY TABLES
# ==========================================
class Country(Base):
    __tablename__ = "countries"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)

    # One Country has many Pranths
    pranths = relationship("Pranth", back_populates="country")
    users = relationship("User", back_populates="country")

class Pranth(Base):
    __tablename__ = "pranths"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    
    # ForeignKey links this Pranth to a specific Country
    country_id = Column(Integer, ForeignKey("countries.id"))

    country = relationship("Country", back_populates="pranths")
    users = relationship("User", back_populates="pranth")

# ==========================================
# 3. USERS TABLE (Authentication & Security)
# ==========================================
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)

    # 🔒 CRYPTO FIELDS
    email = Column(String, nullable=False) 
    email_hash = Column(String, unique=True, index=True, nullable=False) 
    password_hash = Column(Text, nullable=False) 

    # 🔗 FOREIGN KEYS
    role_id = Column(Integer, ForeignKey("roles.id"))
    pranth_id = Column(Integer, ForeignKey("pranths.id"), nullable=True)
    country_id = Column(Integer, ForeignKey("countries.id"), nullable=True)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 🤝 RELATIONSHIPS
    role = relationship("Role", back_populates="users")
    country = relationship("Country", back_populates="users") 
    pranth = relationship("Pranth", back_populates="users")
    
    # CHANGED: Now points to Sibirarthi instead of Participant
    sibirarthi_profile = relationship("Sibirarthi", back_populates="user", uselist=False)

# ==========================================
# 4. SIBIRARTHI CATEGORY MODULE (NEW)
# ==========================================
class SibirarthiCategory(Base):
    __tablename__ = "sibirarthi_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)

    # One category can have many Sibirarthis
    sibirarthis = relationship("Sibirarthi", back_populates="category")


# ==========================================
# 5. SIBIRARTHI TABLE (Formerly Participants)
# ==========================================
class Sibirarthi(Base):
    __tablename__ = "sibirarthis" # CHANGED
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    # NEW: Link to the Category Table
    sibirarthi_category_id = Column(Integer, ForeignKey("sibirarthi_categories.id"))
    photo_path = Column(Text, nullable=True)
    
    # Standard Info
    badge_id = Column(String(50), unique=True, nullable=True)
    country = Column(String(100))
    dob = Column(Date)
    gender = Column(String(20))
    age = Column(Integer)
    
    # NEW: Current Responsibility
    current_responsibility = Column(String(200), nullable=True)

    # 🔒 CRYPTO FIELDS
    mobile_number = Column(String, nullable=False)
    mobile_hash = Column(String, unique=True, nullable=False)
    whatsapp_number = Column(String, nullable=True)
    whatsapp_hash = Column(String, unique=True, nullable=True)

    # Emergency & Notes
    emergency_contact_name = Column(String(200))
    emergency_contact_phone = Column(String(20))
    emergency_relation = Column(String(100))
    accompanying_person = Column(Boolean, default=False)
    medical_notes = Column(Text)
    food_preference = Column(String(200))
    remarks = Column(Text)
    
    registration_status = Column(String(50), default="Pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 🤝 RELATIONSHIPS
    user = relationship("User", back_populates="sibirarthi_profile")
    category = relationship("SibirarthiCategory", back_populates="sibirarthis") # NEW
    passport = relationship("PassportDetail", back_populates="sibirarthi", uselist=False) # CHANGED
    visa = relationship("VisaDetail", back_populates="sibirarthi", uselist=False) # CHANGED

# ==========================================
# 6. PASSPORT MODULE
# ==========================================
class PassportDetail(Base):
    __tablename__ = "passport_details"
    
    id = Column(Integer, primary_key=True, index=True)
    # CHANGED: Now references sibirarthis.id
    sibirarthi_id = Column(Integer, ForeignKey("sibirarthis.id")) 
    
    # 🔒 CRYPTO FIELDS
    passport_number = Column(String, nullable=False) 
    passport_hash = Column(String, unique=True, index=True, nullable=False) 
    
    date_of_issue = Column(Date)
    date_of_expiry = Column(Date)
    place_of_issue = Column(String(100))
    file_path = Column(Text) 
    
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    # 🤝 RELATIONSHIPS
    sibirarthi = relationship("Sibirarthi", back_populates="passport")

# ==========================================
# 7. VISA MODULE
# ==========================================
class VisaDetail(Base):
    __tablename__ = "visa_details"
    
    id = Column(Integer, primary_key=True, index=True)
    # CHANGED: Now references sibirarthis.id
    sibirarthi_id = Column(Integer, ForeignKey("sibirarthis.id"))
    
    visa_required = Column(String(50)) 
    
    visa_number = Column(String(100), nullable=True)
    visa_type = Column(String(100), nullable=True)
    issue_date = Column(Date, nullable=True)
    expiry_date = Column(Date, nullable=True)
    status = Column(String(50), default="Pending")
    file_path = Column(Text, nullable=True)
    remarks = Column(Text, nullable=True)
    
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # 🤝 RELATIONSHIPS
    sibirarthi = relationship("Sibirarthi", back_populates="visa")