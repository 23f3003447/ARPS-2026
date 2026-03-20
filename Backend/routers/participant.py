from fastapi import APIRouter, Form, UploadFile
from pydantic import EmailStr, TypeAdapter

import models
from email_utils import send_registration_email
from utils.security import decrypt_data, encrypt_data, hash_for_search, hash_password
import re
import uuid
import magic
from datetime import datetime
from fastapi import HTTPException,File, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
import random
from fastapi import HTTPException, BackgroundTasks
from sqlalchemy.future import select
from datetime import date
from utils.dependencies import get_current_user
import re
router = APIRouter(prefix="/participant", tags=["Participant"])
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB


async def validate_file(file: UploadFile):
    if not file:
        return None

    content = await file.read()

    # Size check
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")

    # MIME type check
    mime = magic.from_buffer(content, mime=True)
    if mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid file type: {mime}")

    await file.seek(0)
    return content


def generate_filename(file: UploadFile, folder: str):
    ext = file.filename.split(".")[-1]
    return f"{folder}/{uuid.uuid4()}.{ext}"


import os, shutil, uuid

UPLOAD_DIR = "uploads/passports"
PHOTO_DIR = "uploads/photos"

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PHOTO_DIR, exist_ok=True)


async def save_file(file: UploadFile, folder: str):
    if not file:
        return None

    ext = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{ext}"

    file_path = os.path.join(folder, filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # ✅ FIX PATH FOR WEB
    file_path = file_path.replace("\\", "/")

    return file_path

CATEGORY_CODE_MAP = {
    "Viswa Vibhag": "VV",
    "Bharat": "BH",
    "Pranth": "PR",
    "Arab Region": "AR"
}


async def generate_badge(db, category_name: str):
    code = CATEGORY_CODE_MAP.get(category_name)

    if not code:
        raise Exception("Invalid category")

    while True:
        number = random.randint(1000, 9999)
        badge = f"ARPS2026{code}{number}"

        # check uniqueness
        result = await db.execute(
            select(models.Participant).where(models.Participant.badge_id == badge)
        )

        if not result.scalars().first():
            return badge


@router.post("/register")
async def register_participant(
    background_tasks: BackgroundTasks,

    fullName: str = Form(...),
    dob: date = Form(...),
    gender: str = Form(...),
    email: str = Form(...),

    mobileCode: str = Form(...),
    mobileNumber: str = Form(...),
    whatsappCode: str = Form(...),
    whatsappNumber: str = Form(...),

    participantCategory: str = Form(...),
    selectedPranth: str = Form(...),
    selectedCountry: str = Form(...),

    currentResponsibility: str = Form(...),

    passportNumber: str = Form(None),
    dateOfIssue: date = Form(None),
    dateOfExpiry: date = Form(None),
    placeOfIssue: str = Form(None),

    visaRequired: str = Form(...),

    passportFile: UploadFile = File(None),
    photoFile: UploadFile = File(...),

    db: AsyncSession = Depends(get_db)
):
    try:
        TypeAdapter(EmailStr).validate_python(email)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid email format")
    # ✅ ADD THIS BLOCK HERE
    if photoFile:
        await validate_file(photoFile)

    if selectedCountry != "Oman" and passportFile:
        await validate_file(passportFile)
    

    if not re.match(r"^[A-Z\s]+$", fullName):
        raise HTTPException(400, "Full name must be uppercase letters only")
    
    if not re.match(r"^\d{7,15}$", mobileNumber):
        raise HTTPException(400, "Invalid mobile number")

    if not re.match(r"^\d{7,15}$", whatsappNumber):
        raise HTTPException(400, "Invalid whatsapp number")
    if selectedCountry != "Oman":
        if not passportNumber or not re.match(r"^[A-Za-z0-9]+$", passportNumber):
            raise HTTPException(400, "Invalid passport number")
        
    if not re.match(r"^[A-Za-z\s]+$", currentResponsibility):
        raise HTTPException(400, "Invalid responsibility")
    
    today = date.today()

    if selectedCountry != "Oman":
        if dateOfIssue >= today:
            raise HTTPException(400, "Date of issue must be before today")

        if dateOfExpiry <= today:
            raise HTTPException(400, "Expiry must be after today")

        if dateOfIssue >= dateOfExpiry:
            raise HTTPException(400, "Expiry must be after issue date")
    try:
        # =========================
        # 🔐 HASH (FOR SEARCH)
        # =========================
        email_hash = hash_for_search(email)
        mobile_hash = hash_for_search(mobileNumber)
        whatsapp_hash = hash_for_search(whatsappNumber)
        passport_hash = hash_for_search(passportNumber) if passportNumber else None

        # =========================
        # 🚫 DUPLICATE CHECKS
        # =========================
        if (await db.execute(
            select(models.User).where(models.User.email_hash == email_hash)
        )).scalars().first():
            raise HTTPException(400, "Email already exists")

        if (await db.execute(
            select(models.User).where(models.User.mobile_hash == mobile_hash)
        )).scalars().first():
            raise HTTPException(400, "Mobile already exists")

        if (await db.execute(
            select(models.User).where(models.User.whatsapp_hash == whatsapp_hash)
        )).scalars().first():
            raise HTTPException(400, "Whatsapp already exists")

        if passport_hash:
            if (await db.execute(
                select(models.PassportDetails).where(
                    models.PassportDetails.passport_hash == passport_hash
                )
            )).scalars().first():
                raise HTTPException(400, "Passport already exists")

        # =========================
        # 🔐 ENCRYPT DATA
        # =========================
        encrypted_email = encrypt_data(email)
        encrypted_mobile = encrypt_data(mobileNumber)
        encrypted_whatsapp = encrypt_data(whatsappNumber)
        encrypted_passport = encrypt_data(passportNumber) if passportNumber else None

        # =========================
        # 🔐 PASSWORD
        # =========================
        raw_password = passportNumber if selectedCountry != "Oman" else mobileNumber
        hashed_password = hash_password(raw_password)

        # =========================
        # 👤 USER
        # =========================
        user = models.User(
            full_name=fullName,

            email=encrypted_email,
            email_hash=email_hash,

            mobile_code=mobileCode,
            mobile_number=encrypted_mobile,
            mobile_hash=mobile_hash,

            whatsapp_code=whatsappCode,
            whatsapp_number=encrypted_whatsapp,
            whatsapp_hash=whatsapp_hash,

            password=hashed_password
        )

        db.add(user)
        await db.flush()

        # =========================
        # MASTER DATA
        # =========================
        category = (await db.execute(
            select(models.ParticipantCategory).where(
                models.ParticipantCategory.name == participantCategory
            )
        )).scalars().first()

        pranth = (await db.execute(
            select(models.Pranth).where(models.Pranth.name == selectedPranth)
        )).scalars().first()

        country = (await db.execute(
            select(models.Country).where(models.Country.name == selectedCountry)
        )).scalars().first()
        badge_id = await generate_badge(db, participantCategory)

        # =========================
        # PARTICIPANT
        # =========================
        participant = models.Participant(
            user_id=user.id,
            participant_category_id=category.id if category else None,
            photo_path = await save_file(photoFile, PHOTO_DIR),
            dob=dob,
            gender=gender,
            current_responsibility=currentResponsibility,
            visa_required=True if visaRequired == "Yes" else False,
            pranth_id=pranth.id if pranth else None,
            country_id=country.id if country else None,
            badge_id=badge_id 
        )

        db.add(participant)
        await db.flush()

        # =========================
        # PASSPORT
        # =========================
        if selectedCountry != "Oman":
            passport = models.PassportDetails(
                participant_id=participant.id,
                passport_number=encrypted_passport,
                passport_hash=passport_hash,
                date_of_issue=dateOfIssue,
                date_of_expiry=dateOfExpiry,
                place_of_issue=placeOfIssue,
                file_path=await save_file(passportFile, UPLOAD_DIR),
            )
            db.add(passport)

        # =========================
        # COMMIT
        # =========================
        await db.commit()

        # =========================
        # EMAIL
        # =========================
        background_tasks.add_task(
            send_registration_email,
            email_to=email,  # RAW email here
            full_name=fullName,
            password=raw_password
        )

        return {"message": "Registration successful"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(500, str(e))
    


@router.get("/dashboard")
async def participant_dashboard(
    user_data: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # 🔐 AUTH CHECK
    # =========================
    if not user_data:
        raise HTTPException(status_code=401, detail="Not authenticated")

    if user_data.get("role") != "participant":
        raise HTTPException(status_code=403, detail="Access denied")

    user_id = int(user_data.get("sub"))

    # =========================
    # 🔍 FETCH PARTICIPANT
    # =========================
    result = await db.execute(
        select(models.Participant)
        .where(models.Participant.user_id == user_id)
    )

    participant = result.scalars().first()

    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")

    # =========================
    # ✅ RESPONSE
    # =========================
    return {
        "badge_id": participant.badge_id
    }



@router.get("/profile")
async def get_profile(
    user_data: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = int(user_data.get("sub"))

    # =========================
    # 🔍 FETCH USER + PARTICIPANT + PASSPORT
    # =========================
    from sqlalchemy.orm import selectinload

    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.participant)
            .selectinload(models.Participant.passport),

            selectinload(models.User.participant)
            .selectinload(models.Participant.category),

            selectinload(models.User.participant)
            .selectinload(models.Participant.country),

            selectinload(models.User.participant)
            .selectinload(models.Participant.pranth),
        )
        .where(models.User.id == user_id)
    )
    user = result.scalars().first()

    if not user or not user.participant:
        raise HTTPException(404, "Participant not found")

    participant = user.participant
    passport = participant.passport

    return {
        "fullName": user.full_name,
        "email": decrypt_data(user.email),

        "mobileNumber": decrypt_data(user.mobile_number),
        "whatsappNumber": decrypt_data(user.whatsapp_number),

        "dob": participant.dob,
        "gender": participant.gender,
        "category": participant.category.name if participant.category else None,
        "country": participant.country.name if participant.country else None,
        "pranth": participant.pranth.name if participant.pranth else None,

        "passportNumber": decrypt_data(passport.passport_number) if passport else None,

        "currentResponsibility": participant.current_responsibility,

        "emergencyContactName": participant.emergency_contact_name,
        "emergencyContactPhone": participant.emergency_contact_number,
        "emergencyRelation": participant.emergency_relation,

        "foodPreference": participant.food_preferences or "None",
        "medicalNotes": participant.medical_notes,

        "profilePhotoUrl": participant.photo_path
    }








from fastapi import Form, UploadFile, File
from routers.participant import save_file, validate_file  # your existing function

@router.post("/profile/update")
async def update_profile(
    user_data: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),

    mobileNumber: str = Form(...),
    whatsappNumber: str = Form(...),
    currentResponsibility: str = Form(...),

    emergencyContactName: str = Form(...),
    emergencyContactPhone: str = Form(...),
    emergencyRelation: str = Form(...),

    foodPreference: str = Form(...),
    medicalNotes: str = Form(None),

    profilePhoto: UploadFile = File(None)
):
    try:
        user_id = int(user_data.get("sub"))

        # =========================
        # 🔍 FETCH USER
        # =========================
        result = await db.execute(
            select(models.User).where(models.User.id == user_id)
        )
        user = result.scalars().first()

        if not user or not user.participant:
            raise HTTPException(404, "Participant not found")

        participant = user.participant

        # =========================
        # 🔐 HASH NEW VALUES
        # =========================
        new_mobile_hash = hash_for_search(mobileNumber)
        new_whatsapp_hash = hash_for_search(whatsappNumber)

        # =========================
        # 🚫 DUPLICATE CHECKS
        # =========================
        existing_mobile = await db.execute(
            select(models.User).where(models.User.mobile_hash == new_mobile_hash)
        )
        mobile_user = existing_mobile.scalars().first()

        if mobile_user and mobile_user.id != user.id:
            raise HTTPException(400, "Mobile number already exists")

        existing_whatsapp = await db.execute(
            select(models.User).where(models.User.whatsapp_hash == new_whatsapp_hash)
        )
        whatsapp_user = existing_whatsapp.scalars().first()

        if whatsapp_user and whatsapp_user.id != user.id:
            raise HTTPException(400, "WhatsApp number already exists")

        # =========================
        # 🔐 ENCRYPT + UPDATE USER
        # =========================
        user.mobile_number = encrypt_data(mobileNumber)
        user.mobile_hash = new_mobile_hash

        user.whatsapp_number = encrypt_data(whatsappNumber)
        user.whatsapp_hash = new_whatsapp_hash

        # =========================
        # 🧾 UPDATE PARTICIPANT
        # =========================
        participant.current_responsibility = currentResponsibility

        participant.emergency_contact_name = emergencyContactName
        participant.emergency_contact_number = emergencyContactPhone
        participant.emergency_relation = emergencyRelation

        participant.food_preferences = foodPreference
        participant.medical_notes = medicalNotes

        # =========================
        # 📸 PHOTO VALIDATION + SAVE
        # =========================
        if profilePhoto:
            await validate_file(profilePhoto)  # 🔥 malware + type check
            participant.photo_path = await save_file(profilePhoto, "uploads/photos")

        # =========================
        # 💾 COMMIT
        # =========================
        await db.commit()

        return {"message": "Profile updated successfully"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(500, str(e))


