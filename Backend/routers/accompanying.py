from fastapi import APIRouter, Depends, Form, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import date
import re
import os

import models
from database import get_db
from utils.dependencies import get_current_user
from utils.security import encrypt_data, hash_for_search
from routers.participant import validate_file
from fastapi.responses import FileResponse
from utils.file_handler import save_file
import random

router = APIRouter(prefix="/accompanying", tags=["Accompanying"])

PASSPORT_DIR = "uploads/accompanying/passports"
PHOTO_DIR = "uploads/accompanying/photos"
VISA_DIR = "uploads/accompanying/visas"

# os.makedirs(PASSPORT_DIR, exist_ok=True)
# os.makedirs(PHOTO_DIR, exist_ok=True)
# os.makedirs(VISA_DIR, exist_ok=True)

async def generate_unique_badge_id(db: AsyncSession):
    prefix = "ARPS2026AC"
    
    while True:
        # 1. Generate a random 4-digit number (0001 to 9999)
        random_num = f"{random.randint(1, 9999):04d}"
        potential_id = f"{prefix}{random_num}"
        
        # 2. Check if this Badge ID already exists in the Volunteer table
        result = await db.execute(
            select(models.Accompanying).where(models.Accompanying.badge_id == potential_id)
        )
        exists = result.scalars().first()
        
        # 3. If it doesn't exist, it's unique! Return it.
        if not exists:
            return potential_id

@router.get("/meta")
async def accompanying_meta(
    user_data: models.User = Depends(get_current_user)
):
    if not user_data or not user_data.participant:
        raise HTTPException(status_code=403, detail="Access denied")

    return {
        "visa_required": user_data.participant.visa_required
    }

@router.post("/add")
async def add_accompanying(
    fullName: str = Form(...),
    dob: date = Form(...),
    gender: str = Form(...),

    medicalNotes: str = Form(None),
    foodPreference: str = Form(None),
    remarks: str = Form(None),

    passportNumber: str = Form(None),
    dateOfIssue: date = Form(None),
    dateOfExpiry: date = Form(None),
    placeOfIssue: str = Form(None),

    photoFile: UploadFile = File(...),
    passportFile: UploadFile = File(None),

    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # AUTH CHECK
        # =========================
        if not user_data or not user_data.participant:
            raise HTTPException(status_code=403, detail="Access denied")

        participant = user_data.participant
        visa_required = participant.visa_required

        # =========================
        # VALIDATIONS
        # =========================

        # Full name
        if not re.match(r"^[A-Z\s]+$", fullName):
            raise HTTPException(status_code=400, detail="Full name must be uppercase letters only")

        # Photo validation
        await validate_file(photoFile)

        # Passport validation only if visa required
        if visa_required:
            if not passportNumber or not re.match(r"^[A-Za-z0-9]+$", passportNumber):
                raise HTTPException(status_code=400, detail="Invalid passport number")

            if not passportFile:
                raise HTTPException(status_code=400, detail="Passport file required")

            await validate_file(passportFile)

            today = date.today()

            if dateOfIssue >= today:
                raise HTTPException(400, "Date of issue must be before today")

            if dateOfExpiry <= today:
                raise HTTPException(400, "Expiry must be after today")

            if dateOfIssue >= dateOfExpiry:
                raise HTTPException(400, "Expiry must be after issue date")

        # =========================
        # DUPLICATE PASSPORT CHECK (BOTH TABLES)
        # =========================
        passport_hash = hash_for_search(passportNumber) if passportNumber else None

        if passport_hash:
            existing_participant = await db.execute(
                select(models.PassportDetails).where(
                    models.PassportDetails.passport_hash == passport_hash
                )
            )

            existing_accompanying = await db.execute(
                select(models.AccompanyingPassportDetails).where(
                    models.AccompanyingPassportDetails.passport_hash == passport_hash
                )
            )

            if existing_participant.scalars().first() or existing_accompanying.scalars().first():
                raise HTTPException(status_code=400, detail="Passport already exists")

        # =========================
        # CREATE ACCOMPANYING
        # =========================
        accompanying = models.Accompanying(
            participant_id=participant.id,
            full_name=fullName,
            dob=dob,
            gender=gender,
            medical_notes=medicalNotes,
            food_preference=foodPreference,
            remarks=remarks,
            badge_id= await generate_unique_badge_id(db)
        )

        db.add(accompanying)
        await db.flush()

        # =========================
        # PASSPORT (IF REQUIRED)
        # =========================
        if visa_required:
            passport = models.AccompanyingPassportDetails(
                accompanying_id=accompanying.id,
                passport_number=encrypt_data(passportNumber),
                passport_hash=passport_hash,
                date_of_issue=dateOfIssue,
                date_of_expiry=dateOfExpiry,
                place_of_issue=placeOfIssue,
                file_path=await save_file(passportFile, "accompanying", "passports"),
            )
            db.add(passport)

        # =========================
        # SAVE PHOTO
        # =========================
        accompanying.photo_path = await save_file(photoFile, "accompanying", "photos")

        # =========================
        # UPDATE PARTICIPANT FLAG
        # =========================
        participant.accompanying_person = True

        # =========================
        # COMMIT
        # =========================
        await db.commit()

        return {"message": "Accompanying person added successfully"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    
from sqlalchemy.orm import selectinload

@router.get("/list")
async def get_accompanying(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.participant:
        raise HTTPException(status_code=403, detail="Access denied")

    participant = user_data.participant

    result = await db.execute(
        select(models.Accompanying)
        .options(selectinload(models.Accompanying.visa))
        .where(models.Accompanying.participant_id == participant.id)
    )

    people = result.scalars().all()

    response = []

    for p in people:
        if not participant.visa_required:
            visa_status = "---"
            visa_file = None

        elif not p.visa:
            visa_status = "Pending"
            visa_file = None

        else:
            visa_status = "Uploaded"
            visa_file = p.visa.file_path  # stored path

        response.append({
            "id": p.id,
            "full_name": p.full_name,
            "gender": p.gender,
            "badge_id": p.badge_id,
            "visa_status": visa_status,
            "visa_file": visa_file,
            "photo": p.photo_path,  # stored path
            "dob": p.dob.isoformat()
        })

    return response

@router.get("/download-visa/{filename}")
async def download_accompanying_visa(filename: str):
    file_path = VISA_DIR / filename

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(
        path=file_path,
        filename=f"Accompanying_Visa_{filename}",
        media_type="application/pdf"
    )