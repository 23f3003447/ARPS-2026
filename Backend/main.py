import re
import os
import shutil
import uuid
import random
import models
from dotenv import load_dotenv

from fastapi import FastAPI, Depends, Form, HTTPException, BackgroundTasks, File, UploadFile, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy.future import select
from datetime import date

from email_utils import send_registration_email, send_recovery_email
from crypto_utils import encrypt_data, hash_data, decrypt_data
from pydantic import BaseModel
from file_validator import validate_file

from database import engine, Base, get_db

# --- SETUP ENVIRONMENT & UPLOAD DIR ---
load_dotenv()
SEND_EMAILS = os.getenv("SEND_EMAILS", "true").lower() == "true"
# Build absolute paths based on the current directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

UPLOAD_DIR = os.path.join(BASE_DIR, os.getenv("PASSPORT_UPLOAD_DIR", "uploads/passports"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

PHOTO_UPLOAD_DIR = os.path.join(BASE_DIR, os.getenv("PHOTO_UPLOAD_DIR", "uploads/photos"))
os.makedirs(PHOTO_UPLOAD_DIR, exist_ok=True)

app = FastAPI()

# Enable CORS
origins = ["http://localhost:3000", "http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create Database Tables on Startup
# ==========================================
# 🚀 DATABASE BOOTSTRAP (AUTO-SEEDING)
# ==========================================
# Create a local session factory just for background/startup tasks
AsyncSessionLocal = sessionmaker(
    bind=engine, class_=AsyncSession, expire_on_commit=False
)

async def seed_master_data():
    """Checks for Master Data on startup and inserts it if missing."""
    async with AsyncSessionLocal() as db:
        try:
            # 1. SEED ROLES
            roles = [
                "Administrator", "Event Administrator", "Backend Support Team",
                "Regional Viewer", "Pranth Viewer", "Sibirarthi",
                "Vyavasta Pramukh", "Samyojak", "Karyakarta", "Helpdesk"
            ]
            for r in roles:
                exists = await db.execute(select(models.Role).where(models.Role.role_name == r))
                if not exists.scalars().first():
                    db.add(models.Role(role_name=r))

            # 2. SEED CATEGORIES
            categories = ["Pranth", "Arab Region", "Viswa Vibhag", "Bharat"]
            for cat in categories:
                exists = await db.execute(select(models.SibirarthiCategory).where(models.SibirarthiCategory.name == cat))
                if not exists.scalars().first():
                    db.add(models.SibirarthiCategory(name=cat))

            # 3. SEED COUNTRIES & PRANTHS
            country_pranth_map = {
                "Bahrain": ["Bahrain"],
                "Egypt": ["Egypt"],
                "Kingdom of Saudi Arabia (KSA)": ["KSA Poorvam", "KSA Madhyam", "KSA Utharam"],
                "Kuwait": ["Kuwait"],
                "Oman": ["Salalah", "Muscat"], 
                "Qatar": ["Qatar"],
                "United Arab Emirates (UAE)": ["UAE Utharam", "UAE Madhyam", "UAE Dakshinam"],
                "NA": ["NA"]
            }

            for country_name, pranth_list in country_pranth_map.items():
                q_country = await db.execute(select(models.Country).where(models.Country.name == country_name))
                country_obj = q_country.scalars().first()
                
                if not country_obj:
                    country_obj = models.Country(name=country_name)
                    db.add(country_obj)
                    await db.flush() 
                
                for pranth_name in pranth_list:
                    q_pranth = await db.execute(select(models.Pranth).where(models.Pranth.name == pranth_name))
                    if not q_pranth.scalars().first():
                        db.add(models.Pranth(name=pranth_name, country_id=country_obj.id))
            
            await db.commit()
            print("✅ Master data verified and seeded successfully.")
        except Exception as e:
            print(f"⚠️ Error seeding database: {e}")
            await db.rollback()

# Hook it into FastAPI's startup
@app.on_event("startup")
async def startup():
    # 1. Create tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # 2. Run the seeder to verify data
    await seed_master_data()

# ==========================================
# 📝 REGISTRATION ENDPOINT
# ==========================================
@app.post("/register")
async def register_user(
    fullName: str = Form(...),
    dob: date = Form(...),
    gender: str = Form(...),
    age: int = Form(...),
    email: str = Form(...),
    mobileCode: str = Form(...),
    mobileNumber: str = Form(...),
    whatsappCode: str = Form(...), 
    whatsappNumber: str = Form(...),
    
    sibirarthiCategory: str = Form(...), 
    selectedPranth: str = Form(...),     
    selectedCountry: str = Form(...),    
    currentResponsibility: str = Form(...),
    
    passportNumber: str = Form(...),
    dateOfIssue: date = Form(...),
    dateOfExpiry: date = Form(...),
    placeOfIssue: str = Form(...),
    visaRequired: str = Form(...),
    
    passportFile: UploadFile = File(...),
    photoFile: UploadFile = File(...), # 📸 NEW: Passport size photo
    
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db)
):
    # 1. Basic & Regex Validation
    if not fullName.strip() or not email.strip() or not passportNumber.strip():
        raise HTTPException(status_code=400, detail="Mandatory fields cannot be empty")

    # 🛡️ NEW: Backend Regex Validations to match frontend
    if not re.fullmatch(r"^[A-Z\s]+$", fullName):
        raise HTTPException(status_code=400, detail="Full name must contain only capital letters and spaces.")
        
    if not re.fullmatch(r"^\d+$", mobileNumber):
        raise HTTPException(status_code=400, detail="Mobile number must contain only numbers.")
        
    if whatsappNumber and not re.fullmatch(r"^\d+$", whatsappNumber):
        raise HTTPException(status_code=400, detail="WhatsApp number must contain only numbers.")

    # Validate both files using your existing validator
    await validate_file(passportFile)
    await validate_file(photoFile)

    # 2. Generate Safe Filenames & Save Files
    ext_map = {"application/pdf": ".pdf", "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/png": ".png"}
    
    # Save Passport
    passport_ext = ext_map.get(passportFile.content_type, ".pdf")
    passport_filename = f"passport_{uuid.uuid4()}{passport_ext}"
    passport_save_path = os.path.join(UPLOAD_DIR, passport_filename)
    with open(passport_save_path, "wb") as buffer:
        shutil.copyfileobj(passportFile.file, buffer)

    # 📸 NEW: Save Photo
    # Defaulting to .jpg since photos are usually images
    photo_ext = ext_map.get(photoFile.content_type, ".jpg") 
    photo_filename = f"photo_{uuid.uuid4()}{photo_ext}"
    photo_save_path = os.path.join(PHOTO_UPLOAD_DIR, photo_filename)
    with open(photo_save_path, "wb") as buffer:
        shutil.copyfileobj(photoFile.file, buffer)

    try:
        # 3. Generate Fingerprints for Security
        email_fingerprint = hash_data(email)
        mobile_fingerprint = hash_data(mobileNumber)
        passport_fingerprint = hash_data(passportNumber)

        # 4. Check for Duplicates 
        q_email = await db.execute(select(models.User).where(models.User.email_hash == email_fingerprint))
        if q_email.scalars().first():
            raise HTTPException(status_code=400, detail="Email already registered")
            
        q_mobile = await db.execute(select(models.Sibirarthi).where(models.Sibirarthi.mobile_hash == mobile_fingerprint))
        if q_mobile.scalars().first():
            raise HTTPException(status_code=400, detail="Mobile number already registered")

        q_passport = await db.execute(select(models.PassportDetail).where(models.PassportDetail.passport_hash == passport_fingerprint))
        if q_passport.scalars().first():
            raise HTTPException(status_code=400, detail="Passport already registered")

# 5. Lookups for Master Data 
        q_role = await db.execute(select(models.Role).where(models.Role.role_name == "Sibirarthi"))
        role_obj = q_role.scalars().first()

        q_category = await db.execute(select(models.SibirarthiCategory).where(models.SibirarthiCategory.name == sibirarthiCategory))
        category_obj = q_category.scalars().first()

        # 🛑 NEW: Auto-assign 'NA' for specific categories
        if sibirarthiCategory in ["Viswa Vibhag", "Bharat"]:
            selectedCountry = "NA"
            selectedPranth = "NA"

        q_country = await db.execute(select(models.Country).where(models.Country.name == selectedCountry))
        country_obj = q_country.scalars().first()

        q_pranth = await db.execute(select(models.Pranth).where(models.Pranth.name == selectedPranth))
        pranth_obj = q_pranth.scalars().first()

        if not all([role_obj, category_obj, country_obj, pranth_obj]):
            raise HTTPException(status_code=400, detail="Invalid Category, Country, or Pranth selected.")


        # 🎫 6. GENERATE UNIQUE BADGE ID
        category_initials = {
            "Pranth": "PR",
            "Arab Region": "AR",
            "Viswa Vibhag": "VV",
            "Bharat": "BH"
        }
        
        # Get the initial, fallback to 'XX' just in case something weird happens
        initial = category_initials.get(sibirarthiCategory, "XX") 

        while True:
            # Generate a random 4-digit number (e.g., 0492, 5921)
            random_num = f"{random.randint(1000, 9999)}"
            generated_badge_id = f"ARPS2026{initial}{random_num}"
            
            # Ask the database: "Does anyone else have this exact Badge ID?"
            q_badge = await db.execute(select(models.Sibirarthi).where(models.Sibirarthi.badge_id == generated_badge_id))
            if not q_badge.scalars().first():
                # If no one has it, break the loop! It's perfectly unique.
                break


        # 7. Create the USER 
        new_user = models.User(
            full_name=fullName,
            email=encrypt_data(email),
            email_hash=email_fingerprint,
            password_hash=hash_data(passportNumber), 
            role_id=role_obj.id,
            country_id=country_obj.id,
            pranth_id=pranth_obj.id
        )
        db.add(new_user)
        await db.flush() 

        # 8. Create the SIBIRARTHI 
        new_sibirarthi = models.Sibirarthi(
            user_id=new_user.id,
            sibirarthi_category_id=category_obj.id,
            badge_id=generated_badge_id, # 🎫 NEW: Assigning the generated Badge ID
            country=selectedCountry,
            dob=dob,
            gender=gender,
            age=age,
            current_responsibility=currentResponsibility, 
            mobile_number=encrypt_data(mobileNumber),
            mobile_hash=mobile_fingerprint,
            whatsapp_number=encrypt_data(whatsappNumber) if whatsappNumber else None,
            whatsapp_hash=hash_data(whatsappNumber) if whatsappNumber else None,
            photo_path=photo_filename 
        )
        db.add(new_sibirarthi)
        await db.flush() 

        # 8. Create the PASSPORT Record
        new_passport = models.PassportDetail(
            sibirarthi_id=new_sibirarthi.id,
            passport_number=encrypt_data(passportNumber),
            passport_hash=passport_fingerprint,
            date_of_issue=dateOfIssue,
            date_of_expiry=dateOfExpiry,
            place_of_issue=placeOfIssue,
            file_path=passport_filename 
        )
        db.add(new_passport)

        # 9. Create the VISA Record
        initial_visa_status = "Pending" if visaRequired.lower() == "yes" else "Not Required"
        new_visa = models.VisaDetail(
            sibirarthi_id=new_sibirarthi.id,
            visa_required=visaRequired,
            status=initial_visa_status
        )
        db.add(new_visa)
        
        # 🚀 10. COMMIT EVERYTHING AT ONCE
        await db.commit()
        await db.refresh(new_user)

        # Send Email
        if SEND_EMAILS:
            background_tasks.add_task(
                send_registration_email, 
                email_to=email, 
                full_name=fullName, 
                password=passportNumber
            )
        else:            print(f"[EMAIL DISABLED] Registration email skipped for {email}")

        return {"status": "success", "message": "Registration successful"}

    except HTTPException as he:
        raise he
    except Exception as e:
        await db.rollback()
        print(f"Server Error: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error")


# ==========================================
# 🔐 LOGIN ENDPOINT
# ==========================================
class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/login")
async def login_user(payload: LoginRequest, response: Response, db: AsyncSession = Depends(get_db)):
    
    # 1. Find User by Email Hash
    email_fingerprint = hash_data(payload.email)
    result = await db.execute(select(models.User).where(models.User.email_hash == email_fingerprint))
    user = result.scalars().first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # 2. Verify Password 
    if hash_data(payload.password) != user.password_hash:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # 3. Get User Role
    q_role = await db.execute(select(models.Role).where(models.Role.id == user.role_id))
    role_obj = q_role.scalars().first()
    role_name = role_obj.role_name if role_obj else "Sibirarthi"

    # 4. Set Cookies
    response.set_cookie(
        key="access_token",
        value=f"fake-jwt-token-{user.id}",
        httponly=True,
        max_age=86400,
        samesite="lax",
        secure=False
    )

    response.set_cookie(
        key="user_role",
        value=role_name,
        httponly=False,
        max_age=86400,
        samesite="lax",
        secure=False
    )

    return {
        "status": "success", 
        "message": "Login successful", 
        "user_id": user.id,
        "name": user.full_name,
        "role": role_name
    }

# ==========================================
# 🔑 FORGOT PASSWORD ENDPOINT
# ==========================================
class ForgotPasswordRequest(BaseModel):
    email: str

@app.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    # 1. Find User by Email Hash
    email_fingerprint = hash_data(payload.email)
    result = await db.execute(select(models.User).where(models.User.email_hash == email_fingerprint))
    user = result.scalars().first()

    if not user:
        return {"status": "success", "message": "If your email is registered, you will receive a reset link shortly."}

    # 2. Find the Passport Number to email to them
    # We join User -> Sibirarthi -> PassportDetail
    q_passport = await db.execute(
        select(models.PassportDetail.passport_number)
        .join(models.Sibirarthi, models.Sibirarthi.id == models.PassportDetail.sibirarthi_id)
        .where(models.Sibirarthi.user_id == user.id)
    )
    encrypted_passport = q_passport.scalars().first()

    if encrypted_passport:
        recovered_pass = decrypt_data(encrypted_passport)

        # 3. Send Email in Background
        if SEND_EMAILS:
            background_tasks.add_task(
                send_recovery_email,
                email_to=payload.email,
                full_name=user.full_name,
                recovered_password=recovered_pass
            )
        else:
            print(f"[EMAIL DISABLED] Recovery email skipped for {payload.email}")

    return {"status": "success", "message": "If your email is registered, you will receive a reset link shortly."}