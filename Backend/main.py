import shutil
import uuid
import os
from dotenv import load_dotenv
import re
from fastapi import FastAPI, Depends, Form, HTTPException, BackgroundTasks, Body, UploadFile, File, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import date
from typing import Optional
from email_utils import send_registration_email, send_recovery_email
from crypto_utils import encrypt_data, hash_data, decrypt_data
from pydantic import BaseModel
from file_validator import validate_file

from database import engine, Base, get_db
import models
from models import Registration

load_dotenv()
# Read the path from .env. Default to a local 'uploads' folder if missing.
UPLOAD_DIR = os.getenv("PASSPORT_UPLOAD_DIR", "uploads/passports")

# Create the directory immediately if it doesn't exist
os.makedirs(UPLOAD_DIR, exist_ok=True)
print(f" Storing passports in: {UPLOAD_DIR}")

app = FastAPI()

# Enable CORS for your React App
origins = ["http://localhost:3000", "http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create Database Tables on Startup
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@app.post("/register")
async def register_user(
    # --- 1. Form Inputs (All set to Form(...) means they are required) ---
    fullName: str = Form(...),
    dob: date = Form(...),
    gender: str = Form(...),
    age: int = Form(...),
    email: str = Form(...),
    
    mobileCode: str = Form(...),
    mobileNumber: str = Form(...),
    
    # I've made these required based on your request "All fields compulsory"
    # If you want them optional, change Form(...) to Form(None)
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
    
    # Dependencies
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db)
):
    # ==========================================
    # 🚨 CUSTOM VALIDATION BLOCK START
    # ==========================================

    # 1. Check for Empty Strings (FastAPI allows "" by default, we must block it)
    mandatory_fields = {
        "Full Name": fullName,
        "Gender": gender,
        "Email": email,
        "Mobile Number": mobileNumber,
        "Passport Number": passportNumber,
        "Place of Issue": placeOfIssue,
        "Current Responsibility": currentResponsibility
    }
    for field_name, value in mandatory_fields.items():
        if not value or not value.strip():
            raise HTTPException(status_code=400, detail=f"{field_name} cannot be empty")

    # 2. Validate Email Format
    # Regex explanation: valid chars + @ + valid chars + . + valid chars
    email_regex = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
    if not re.match(email_regex, email):
        raise HTTPException(status_code=400, detail="Invalid Email Address format")

    # 3. Validate Mobile Number (Digits only, length 7-15)
    # This prevents users from entering "123" or "abcdef"
    if not mobileNumber.isdigit() or len(mobileNumber) < 7 or len(mobileNumber) > 15:
        raise HTTPException(status_code=400, detail="Mobile Number must be valid (7-15 digits)")
    
    # (Optional) Validate WhatsApp if it's meant to be a number too
    if not whatsappNumber.isdigit() or len(whatsappNumber) < 7 or len(whatsappNumber) > 15:
        raise HTTPException(status_code=400, detail="WhatsApp Number must be valid")

    # 4. Passport Date Logic
    # Rule: Issue Date < Expiry Date
    if dateOfIssue >= dateOfExpiry:
        raise HTTPException(status_code=400, detail="Passport Date of Issue must be before Date of Expiry")

    # Rule: Passport should not be expired (Optional, but good practice)
    if dateOfExpiry < date.today():
        raise HTTPException(status_code=400, detail="Passport has already expired")

    # ==========================================
    # 🚨 VALIDATION BLOCK END
    # ==========================================

    try:
        # ==========================
        # 🛡️ SECURITY & FILE UPLOAD (NEW BLOCK)
        # ==========================
        
        # 1. Validate File Security (Size & Type)
        await validate_file(passportFile)

        # 2. Generate Safe Filename
        # We rename the file to a random UUID to prevent overwriting/hacking
        # We try to detect extension from content_type, default to .pdf
        ext_map = {"application/pdf": ".pdf", "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/png": ".png"}
        file_extension = ext_map.get(passportFile.content_type, ".pdf")
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        
        # 3. Save File to Disk
        save_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        with open(save_path, "wb") as buffer:
            shutil.copyfileobj(passportFile.file, buffer)

        # ==========================
        # 💾 DATABASE OPERATIONS
        # ==========================

        # 4. Generate Hashes for Duplicate Checking
        email_fingerprint = hash_data(email)
        passport_fingerprint = hash_data(passportNumber)
        whatsapp_fingerprint = hash_data(whatsappNumber)
        mobile_fingerprint = hash_data(mobileNumber)

        # 5. Check Duplicates (Existing Logic)
        q_email = await db.execute(select(models.Registration).where(models.Registration.email_hash == email_fingerprint))
        if q_email.scalars().first():
            raise HTTPException(status_code=400, detail="Email already registered")

        q_passport = await db.execute(select(models.Registration).where(models.Registration.passport_hash == passport_fingerprint))
        if q_passport.scalars().first():
            raise HTTPException(status_code=400, detail="Passport number already registered")
        
        q_mobile = await db.execute(select(models.Registration).where(models.Registration.mobile_hash == mobile_fingerprint))
        if q_mobile.scalars().first():
            raise HTTPException(status_code=400, detail="Mobile number already registered")
        
        if whatsappNumber:
            q_whatsapp = await db.execute(select(models.Registration).where(models.Registration.whatsapp_hash == whatsapp_fingerprint))
            if q_whatsapp.scalars().first():
                raise HTTPException(status_code=400, detail="WhatsApp number already registered")

        # 6. Create Record (Add passport_file_path)
        new_registration = models.Registration(
            full_name=fullName,
            dob=dob,
            gender=gender,
            age=age,
            
            # 📂 NEW: SAVE FILENAME TO DB
            passport_file_path=unique_filename, 

            # 🔒 ENCRYPT SENSITIVE DATA
            email=encrypt_data(email),
            mobile_number=encrypt_data(mobileNumber),
            whatsapp_number=encrypt_data(whatsappNumber),
            passport_number=encrypt_data(passportNumber),
            
            # 🔍 SAVE HASHES
            email_hash=email_fingerprint,
            passport_hash=passport_fingerprint,
            whatsapp_hash=whatsapp_fingerprint,
            mobile_hash=mobile_fingerprint,
            
            # Standard Data
            mobile_code=mobileCode,
            whatsapp_code=whatsappCode,
            sibirarthi_category=sibirarthiCategory,
            selected_pranth=selectedPranth,
            selected_country=selectedCountry,
            current_responsibility=currentResponsibility,
            date_of_issue=dateOfIssue,
            date_of_expiry=dateOfExpiry,
            place_of_issue=placeOfIssue,
            visa_required=visaRequired
        )

        db.add(new_registration)
        await db.commit()
        await db.refresh(new_registration)

        # 7. Send Email (Background Task)
        background_tasks.add_task(
            send_registration_email, 
            email_to=email, 
            full_name=fullName, 
            password=passportNumber
        )

        return {"status": "success", "message": "Registration successful", "id": new_registration.id}

    except HTTPException as he:
        # If file validation fails, we want to catch it here
        raise he
    except Exception as e:
        await db.rollback()
        print(f"Server Error: {e}")
        raise HTTPException(status_code=500, detail="Internal Server Error")

@app.get("/registrations")
async def get_registrations(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(models.Registration))
    registrations = result.scalars().all()
    return registrations

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/login")
async def login_user(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    
    # --- Step 1: Find the User ---
    # We search using the Email Hash (Fingerprint)
    email_fingerprint = hash_data(payload.email)
    
    result = await db.execute(select(models.Registration).where(models.Registration.email_hash == email_fingerprint))
    user = result.scalars().first()

    if not user:
        # User not found
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # --- Step 2: Verify Password (Passport Number) ---
    # Decrypt the stored passport number to check against input password
    decrypted_passport = decrypt_data(user.passport_number)
    
    # Compare (using strip() to remove accidental spaces)
    if payload.password.strip() != decrypted_passport:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # --- Step 3: Success ---
    return {
        "status": "success", 
        "message": "Login successful", 
        "token": f"fake-jwt-token-{user.id}", 
        "user_id": user.id,
        "name": user.full_name
    }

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
    
    result = await db.execute(select(models.Registration).where(models.Registration.email_hash == email_fingerprint))
    user = result.scalars().first()

    # 2. Security Handling
    # Even if the user is NOT found, we return "Success" to the frontend.
    # This prevents hackers from guessing which emails are registered ("Email Enumeration Attack").
    if not user:
        # We just return success but don't send an email
        return {"status": "success", "message": "If your email is registered, you will receive a reset link shortly."}

    # 3. Decrypt the Password (Passport Number)
    recovered_pass = decrypt_data(user.passport_number)

    # 4. Send Email in Background
    background_tasks.add_task(
        send_recovery_email,
        email_to=payload.email,
        full_name=user.full_name,
        recovered_password=recovered_pass
    )

    return {"status": "success", "message": "If your email is registered, you will receive a reset link shortly."}