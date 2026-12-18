import re
import models

from fastapi import APIRouter, Depends, Form, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from utils.dependencies import get_current_user
from utils.security import encrypt_data, hash_for_search
from utils.file_handler import save_file
from datetime import date
from routers.admin import generate_badge
from database import get_db
from file_validator import (validate_file,ALLOWED_PHOTO_TYPES)
from routers.private_files import authorize_private_file
from utils.file_paths import resolve_upload_path
import logging

logger = logging.getLogger(__name__)


router = APIRouter(prefix="/accompanying", tags=["Accompanying"])

@router.get("/meta")
async def accompanying_meta(
    user_data: models.User = Depends(get_current_user)
):
    if not user_data or not user_data.participant:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    return user_data.participant.accompanying_shared_details()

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
    saved_files = []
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

        if dob >= date.today():
            raise HTTPException(
                status_code=400,
                detail="Date of birth must be before today"
            )

        if gender not in ["Male", "Female"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid gender"
            )

        if foodPreference == "Yes" and not (remarks or "").strip():
            raise HTTPException(
                status_code=400,
                detail="Please specify dietary requirements"
            )


        # Photo validation
        await validate_file(photoFile,ALLOWED_PHOTO_TYPES)

        # Passport validation only if visa required
        if visa_required:
            if not passportNumber or not re.match(r"^[A-Za-z0-9]+$", passportNumber):
                raise HTTPException(status_code=400, detail="Invalid passport number")

            if not passportFile:
                raise HTTPException(status_code=400, detail="Passport file required")

            await validate_file(passportFile,{"application/pdf"})

            if not dateOfIssue or not dateOfExpiry or not (
                placeOfIssue or ""
            ).strip():
                raise HTTPException(
                    status_code=400,
                    detail="All passport details are required"
                )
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
        badge = await generate_badge(db,"accompanying","ARPS2026AC")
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
            badge_id= badge
        )

        db.add(accompanying)
        await db.flush()

        passport_path = await save_file(passportFile,"accompanying","passports")
        saved_files.append(passport_path)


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
                file_path=passport_path,
            )
            db.add(passport)

        # =========================
        # SAVE PHOTO
        # =========================

        photo_path = await save_file(photoFile,"accompanying","photos")
        saved_files.append(photo_path)
        accompanying.photo_path = photo_path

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

        # Remove files from failed registrations.

        for file_path in saved_files:

            if file_path:

                try:

                    resolve_upload_path(
                        file_path
                    ).unlink(
                        missing_ok=True
                    )

                except (ValueError, OSError, RuntimeError):

                    logger.exception(
                        "Failed to clean up accompanying file"
                    )

        raise e

    except Exception as e:
        await db.rollback()

        # Remove files from failed registrations.

        for file_path in saved_files:

            if file_path:

                try:

                    resolve_upload_path(
                        file_path
                    ).unlink(
                        missing_ok=True
                    )

                except (ValueError, OSError, RuntimeError):

                    logger.exception(
                        "Failed to clean up accompanying file"
                    )

        raise HTTPException(status_code=500, detail=str(e))
    
@router.get("/list")
async def get_accompanying(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.participant:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    participant = user_data.participant

    result = await db.execute(
        select(models.Accompanying)
        .options(
            selectinload(models.Accompanying.visa)
        )
        .where(
            models.Accompanying.participant_id
            == participant.id
        )
        .order_by(models.Accompanying.id)
    )

    people = result.scalars().all()

    response = []

    for person in people:

        if not participant.visa_required:
            visa_status = "---"
            visa_file = None

        elif not person.visa:
            visa_status = "Pending"
            visa_file = None

        else:
            visa_status = person.visa.visa_status or (
                "Uploaded"
                if person.visa.file_path
                else "Pending"
            )

            visa_file = person.visa.file_path

        response.append({
            "id": person.id,
            "participant_id": participant.id,

            "full_name": person.full_name,
            "gender": person.gender,
            "badge_id": person.badge_id,
            "photo": person.photo_path,
            "dob": (
                person.dob.isoformat()
                if person.dob else None
            ),

            "visa_status": visa_status,
            "visa_file": visa_file,

            "shared_details": (
                participant.accompanying_shared_details()
            )
        })

    return response

# ==========================================
# SECURE ACCOMPANYING VISA DOWNLOAD
# ==========================================

@router.get("/download-visa/{filename}")
async def download_accompanying_visa(

    filename: str,

    user_data: models.User = Depends(
        get_current_user
    ),

    db: AsyncSession = Depends(get_db)
):

    relative_path = (

        f"private_uploads/accompanying/visas/{filename}"
    )

    file_path = await authorize_private_file(

        relative_path,

        user_data,

        db
    )

    return FileResponse(

        path=file_path,

        filename=(
            f"Accompanying_Visa_{file_path.name}"
        ),

        content_disposition_type="attachment",

        headers={

            "Cache-Control": "private, no-store",

            "X-Content-Type-Options": "nosniff"

        }
    )

