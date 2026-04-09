import re
import models
import random

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from utils.security import encrypt_data, hash_for_search, hash_password
from utils.file_handler import save_file
from email_utils import send_v_registration_email
from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile, BackgroundTasks
from routers.participant import validate_file
from database import get_db

router = APIRouter(prefix="/volunteer", tags=["Volunteer"])

async def generate_unique_badge_id(db: AsyncSession):
    prefix = "ARPS2026VT"
    
    while True:
        # 1. Generate a random 4-digit number (0001 to 9999)
        random_num = f"{random.randint(1, 9999):04d}"
        potential_id = f"{prefix}{random_num}"
        
        # 2. Check if this Badge ID already exists in the Volunteer table
        result = await db.execute(
            select(models.Volunteer).where(models.Volunteer.badge_id == potential_id)
        )
        exists = result.scalars().first()
        
        # 3. If it doesn't exist, it's unique! Return it.
        if not exists:
            return potential_id

def is_same_identity(user, email_hash, mobile_hash, whatsapp_hash,
                     mobileCode, whatsappCode):
    return (
        user.email_hash == email_hash and
        user.mobile_hash == mobile_hash and
        user.whatsapp_hash == whatsapp_hash and
        user.mobile_code == mobileCode and
        user.whatsapp_code == whatsappCode
    )

@router.post("/register")
async def register_volunteer(
    background_tasks: BackgroundTasks,
    fullName: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    mobileCode: str = Form(...),
    mobileNumber: str = Form(...),
    whatsappCode: str = Form(...),
    whatsappNumber: str = Form(...),
    bhag: str = Form(...),
    vibhag: str = Form(...),
    yoga: str = Form(...),
    photo: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # 🔍 1. SERVER-SIDE VALIDATION
    # =========================
    if not re.match(r"^[A-Z\s]+$", fullName):
        raise HTTPException(400, "Full name must be uppercase letters only")
    
    if not re.match(r"^\d{7,15}$", mobileNumber):
        raise HTTPException(400, "Mobile number must be 7-15 digits")

    if not re.match(r"^[a-zA-Z\s]+$", yoga):
        raise HTTPException(400, "Yoga must contain only letters and spaces")

    # Validate Photo (Size and Type)
    await validate_file(photo)

    try:
        # =========================
        # 🔐 2. HASH & DUPLICATE CHECKS
        # =========================
        email_hash = hash_for_search(email)
        mobile_hash = hash_for_search(mobileNumber)
        whatsapp_hash = hash_for_search(whatsappNumber)

        # Check existing User
        existing_user = (await db.execute(
            select(models.User).where(
                (models.User.email_hash == email_hash) |
                (models.User.mobile_hash == mobile_hash) |
                (models.User.whatsapp_hash == whatsapp_hash)
            )
        )).scalars().first()

        if existing_user:
            # 🔴 Check full identity match
            if not is_same_identity(
                existing_user,
                email_hash,
                mobile_hash,
                whatsapp_hash,
                mobileCode,
                whatsappCode
            ):
                raise HTTPException(400, "User with this email or mobile already exists")

            # 🔴 Already volunteer?
            existing_volunteer = (await db.execute(
                select(models.Volunteer).where(models.Volunteer.user_id == existing_user.id)
            )).scalars().first()

            if existing_volunteer:
                raise HTTPException(400, "Already registered as volunteer")

            # ✅ Reuse existing user
            user = existing_user

            # 🔥 IMPORTANT: overwrite password (your rule)
            user.password = hash_password(password)

        else:
            # ✅ Create new user
            user = models.User(
                full_name=fullName,
                email=encrypt_data(email),
                email_hash=email_hash,
                mobile_code=mobileCode,
                mobile_number=encrypt_data(mobileNumber),
                mobile_hash=mobile_hash,
                whatsapp_code=whatsappCode,
                whatsapp_number=encrypt_data(whatsappNumber),
                whatsapp_hash=whatsapp_hash,
                password=hash_password(password)
            )
            db.add(user)
            await db.flush()

        # =========================
        # 🗺️ 4. MASTER DATA LOOKUP
        # =========================
        # Lookup Vibhag
        vibhag_obj = (await db.execute(
            select(models.Vibhag).where(models.Vibhag.name == vibhag)
        )).scalars().first()
        
        # Lookup Bhag
        bhag_obj = (await db.execute(
            select(models.Bhag).where(models.Bhag.name == bhag)
        )).scalars().first()

        # Lookup "Team Member" Role (from your seed data)
        role_obj = (await db.execute(
            select(models.Role).where(models.Role.role_name == "Team Member")
        )).scalars().first()
        # =========================
        # 🤝 5. CREATE VOLUNTEER
        # =========================
        volunteer = models.Volunteer(
            user_id=user.id,
            photo_path=await save_file(photo, "volunteer", "photos"),
            vibhag_id=vibhag_obj.id if vibhag_obj else None,
            bhag_id=bhag_obj.id if bhag_obj else None,
            yoga=yoga,
            approval_status="Pending", # Default status
            role_id=role_obj.id if role_obj else None,
        )
        db.add(volunteer)

        # =========================
        # ✅ 6. COMMIT & NOTIFY
        # =========================
        await db.commit()

        # Optional: Add background task for email
        # background_tasks.add_task(send_volunteer_welcome_email, email, fullName)
        background_tasks.add_task(send_v_registration_email, email, fullName)



        return {"message": "Volunteer registration successful. Pending admin approval."}

    except HTTPException as e:
        await db.rollback()
        raise e
    except Exception as e:
        await db.rollback()
        raise HTTPException(500, f"Internal Server Error: {str(e)}")
  