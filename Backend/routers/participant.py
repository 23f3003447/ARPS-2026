import models
import magic
import random
import re
import os
import shutil
import uuid

from fastapi import APIRouter, Form, UploadFile, HTTPException, File, Depends, BackgroundTasks
from fastapi.responses import FileResponse
from utils.security import decrypt_data, encrypt_data, hash_for_search, hash_password
from utils.dependencies import get_current_user
from utils.file_handler import save_file
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from pydantic import EmailStr, TypeAdapter
from email_utils import send_p_registration_email
from database import get_db
from datetime import date
from pathlib import Path
from routers.master_data import get_settings
import logging

from sqlalchemy.exc import IntegrityError

from file_validator import (
    validate_file as validate_registration_file,
    ALLOWED_PHOTO_TYPES,
    ALLOWED_DOCUMENT_TYPES
)
router = APIRouter(prefix="/participant", tags=["Participant"])
logger = logging.getLogger(__name__)

UPLOAD_DIR1 = Path("uploads/visas")
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]
MAX_FILE_SIZE = 2 * 1024 * 1024

PROFILE_UPLOAD_DIR = "uploads/participant/photos"



def is_same_identity(user, email_hash, mobile_hash, whatsapp_hash,
                     mobileCode, whatsappCode):
    return (
        user.email_hash == email_hash and
        user.mobile_hash == mobile_hash and
        user.whatsapp_hash == whatsapp_hash and
        user.mobile_code == mobileCode and
        user.whatsapp_code == whatsappCode
    )

def calculate_profile_completion(user, participant):
    total_fields = 11
    filled = 0

    # USER
    if user.full_name:
        filled += 1
    if user.email:
        filled += 1
    if user.mobile_number:
        filled += 1
    if user.whatsapp_number:
        filled += 1

    # PARTICIPANT
    if participant.dob:
        filled += 1
    if participant.gender:
        filled += 1
    if participant.country_id:
        filled += 1
    if participant.pranth_id:
        filled += 1
    if participant.participant_category_id:
        filled += 1
    if participant.photo_path:
        filled += 1
    if participant.current_responsibility:
        filled += 1
    # if participant.emergency_contact_name:
    #     filled += 1
    # if participant.emergency_contact_number:
    #     filled += 1
    # if participant.emergency_relation:
    #     filled += 1
    # if participant.food_preferences:
    #     filled += 1
    # if participant.medical_notes:
    #     filled += 1
    # if participant.remarks:
    #     filled += 1

    percentage = int((filled / total_fields) * 100)
    return percentage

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
    permanentAddress: str = Form(...),

    participantCategory: str = Form(...),
    selectedPranth: str = Form(...),
    selectedCountry: str = Form(...),

    currentResponsibility: str = Form(...),

    passportNumber: str = Form(None),
    dateOfIssue: date = Form(None),
    dateOfExpiry: date = Form(None),
    placeOfIssue: str = Form(None),

    visaRequired: str = Form(None),

    passportFile: UploadFile = File(None),
    photoFile: UploadFile = File(...),

    db: AsyncSession = Depends(get_db)
    ):

    saved_files = []

    # ==========================================
    # NORMALIZE INPUTS
    # ==========================================

    fullName = fullName.strip()
    email = email.strip()
    mobileNumber = mobileNumber.strip()
    whatsappNumber = whatsappNumber.strip()
    permanentAddress = permanentAddress.strip()
    currentResponsibility = currentResponsibility.strip()

    if passportNumber:
        passportNumber = passportNumber.strip()

    if placeOfIssue:
        placeOfIssue = placeOfIssue.strip()

    today = date.today()

    # ==========================================
    # PERSONAL DETAILS VALIDATION
    # ==========================================

    try:
        TypeAdapter(EmailStr).validate_python(email)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid email format"
        )

    if not fullName or not re.fullmatch(
        r"[A-Z\s]+", fullName
    ):
        raise HTTPException(
            400,
            "Full name must contain uppercase letters only"
        )

    if len(fullName) > 200:
        raise HTTPException(
            400,
            "Full name cannot exceed 200 characters"
        )

    if dob >= today:
        raise HTTPException(
            400,
            "Invalid date of birth"
        )

    if not gender.strip() or len(gender) > 20:
        raise HTTPException(
            400,
            "Invalid gender"
        )

    if not re.fullmatch(r"\d{7,15}", mobileNumber):
        raise HTTPException(
            400,
            "Invalid mobile number"
        )

    if not re.fullmatch(r"\d{7,15}", whatsappNumber):
        raise HTTPException(
            400,
            "Invalid WhatsApp number"
        )

    if not re.fullmatch(r"\+\d{1,4}", mobileCode):
        raise HTTPException(
            400,
            "Invalid mobile country code"
        )

    if not re.fullmatch(r"\+\d{1,4}", whatsappCode):
        raise HTTPException(
            400,
            "Invalid WhatsApp country code"
        )

    if not permanentAddress:
        raise HTTPException(
            400,
            "Permanent address is required"
        )

    if len(permanentAddress) > 500:
        raise HTTPException(
            400,
            "Permanent address cannot exceed 500 characters"
        )

    if not currentResponsibility or not re.fullmatch(
        r"[A-Za-z\s]+", currentResponsibility
    ):
        raise HTTPException(
            400,
            "Invalid current responsibility"
        )

    if len(currentResponsibility) > 200:
        raise HTTPException(
            400,
            "Current responsibility is too long"
        )    
    # ==========================================
    # DYNAMIC MASTER DATA VALIDATION
    # ==========================================

    participantCategory = participantCategory.strip()

    selectedPranth = selectedPranth.strip()

    selectedCountry = selectedCountry.strip()

    mobileCode = mobileCode.strip()

    whatsappCode = whatsappCode.strip()

    # ==========================================
    # GET CURRENT REGISTRATION SETTINGS
    # ==========================================

    settings = await get_settings(
        db,
        lock=True
    )

    master_country = await db.get(
        models.Country,
        settings.master_country_id
    )

    if (
        not master_country
        or not master_country.is_active
        or master_country.name.upper() == "NA"
    ):

        raise HTTPException(
            503,
            "Registration configuration is unavailable"
        )

    # ==========================================
    # VALIDATE PARTICIPANT CATEGORY
    # ==========================================

    category = (
        await db.execute(

            select(models.ParticipantCategory)

            .where(

                models.ParticipantCategory.name
                == participantCategory,

                models.ParticipantCategory.is_active
                .is_(True)
            )
        )
    ).scalars().first()

    if not category:

        raise HTTPException(
            400,
            "Invalid or inactive participant category"
        )

    # ==========================================
    # DETERMINE WHETHER REGION IS REQUIRED
    # ==========================================

    if not category.requires_region:

        selectedPranth = "NA"

        selectedCountry = "NA"

    else:

        if (
            not selectedPranth
            or not selectedCountry
            or selectedPranth.upper() == "NA"
            or selectedCountry.upper() == "NA"
        ):

            raise HTTPException(
                400,
                "Pranth and country are required"
            )

    # ==========================================
    # VALIDATE COUNTRY
    # ==========================================

    country = (
        await db.execute(

            select(models.Country)

            .where(

                models.Country.name
                == selectedCountry,

                models.Country.is_active.is_(True)
            )
        )
    ).scalars().first()

    if not country:

        raise HTTPException(
            400,
            "Invalid or inactive country"
        )

    # ==========================================
    # VALIDATE PRANTH
    # ==========================================

    pranth = (
        await db.execute(

            select(models.Pranth)

            .where(

                models.Pranth.name
                == selectedPranth,

                models.Pranth.is_active.is_(True)
            )
        )
    ).scalars().first()

    if not pranth:

        raise HTTPException(
            400,
            "Invalid or inactive Pranth"
        )

    # ==========================================
    # VERIFY PRANTH COUNTRY RELATIONSHIP
    # ==========================================

    if pranth.country_id != country.id:

        raise HTTPException(
            400,
            "Selected Pranth does not belong to the selected country"
        )

    # ==========================================
    # VALIDATE ACTIVE COUNTRY CALLING CODES
    # ==========================================

    result = await db.execute(

        select(models.CountryCode.dial_code)

        .where(

            models.CountryCode.is_active.is_(True),

            models.CountryCode.dial_code.in_([
                mobileCode,
                whatsappCode
            ])
        )
    )

    active_codes = set(
        result.scalars().all()
    )

    if mobileCode not in active_codes:

        raise HTTPException(
            400,
            "Invalid or inactive mobile country code"
        )

    if whatsappCode not in active_codes:

        raise HTTPException(
            400,
            "Invalid or inactive WhatsApp country code"
        )

    # ==========================================
    # DETERMINE PASSPORT REQUIREMENT
    # ==========================================

    is_master_country = (

        category.requires_region

        and country.id == settings.master_country_id
    )

    passport_required = not is_master_country


    # ==========================================
    # PHOTOGRAPH VALIDATION
    # ==========================================

    await validate_registration_file(
        photoFile,
        ALLOWED_PHOTO_TYPES
    )

    # ==========================================
    # PASSPORT AND VISA VALIDATION
    # ==========================================

    if not passport_required:

    # Participants from the configured Master
    # Country do not require passport or visa details.

        passportNumber = None
        dateOfIssue = None
        dateOfExpiry = None
        placeOfIssue = None
        passportFile = None

        final_visa_required = False

    else:

        if not passportNumber:
            raise HTTPException(
                400,
                "Passport number is required"
            )

        if not re.fullmatch(
            r"[A-Za-z0-9]+", passportNumber
        ):
            raise HTTPException(
                400,
                "Invalid passport number"
            )

        if not dateOfIssue:
            raise HTTPException(
                400,
                "Passport issue date is required"
            )

        if not dateOfExpiry:
            raise HTTPException(
                400,
                "Passport expiry date is required"
            )

        if not placeOfIssue:
            raise HTTPException(
                400,
                "Passport place of issue is required"
            )

        if len(placeOfIssue) > 100:
            raise HTTPException(
                400,
                "Passport place of issue is too long"
            )

        if dateOfIssue >= today:
            raise HTTPException(
                400,
                "Passport issue date must be before today"
            )

        if dateOfExpiry <= today:
            raise HTTPException(
                400,
                "Passport must not be expired"
            )

        if dateOfIssue >= dateOfExpiry:
            raise HTTPException(
                400,
                "Passport expiry must be after issue date"
            )

        if not passportFile:
            raise HTTPException(
                400,
                "Passport document is required"
            )

        await validate_registration_file(
            passportFile,
            ALLOWED_DOCUMENT_TYPES
        )

        if visaRequired not in {"Yes", "No"}:
            raise HTTPException(
                400,
                "Please specify whether a visa is required"
            )

        final_visa_required = visaRequired == "Yes"

    try:

        # ==========================================
        # HASH SENSITIVE INFORMATION
        # ==========================================

        email_hash = hash_for_search(email)

        mobile_hash = hash_for_search(
            mobileNumber
        )

        whatsapp_hash = hash_for_search(
            whatsappNumber
        )

        passport_hash = (
            hash_for_search(passportNumber.upper())
            if passportNumber else None
        )

        # ==========================================
        # EXISTING USER CHECK
        # ==========================================

        existing_users = (
            await db.execute(
                select(models.User).where(
                    (models.User.email_hash == email_hash)
                    |
                    (models.User.mobile_hash == mobile_hash)
                    |
                    (models.User.whatsapp_hash == whatsapp_hash)
                )
            )
        ).scalars().all()

        existing_user = None

        if existing_users:

            if len(existing_users) > 1:
                raise HTTPException(
                    400,
                    "Contact details conflict with existing accounts"
                )

            existing_user = existing_users[0]

            if not is_same_identity(
                existing_user,
                email_hash,
                mobile_hash,
                whatsapp_hash,
                mobileCode,
                whatsappCode
            ):
                raise HTTPException(
                    400,
                    "Email, mobile or WhatsApp number already exists"
                )

            if existing_user.is_blacklisted:
                raise HTTPException(
                    403,
                    "Registration is not permitted for this account"
                )

            existing_participant = (
                await db.execute(
                    select(models.Participant).where(
                        models.Participant.user_id
                        == existing_user.id
                    )
                )
            ).scalars().first()

            if existing_participant:
                raise HTTPException(
                    400,
                    "Already registered as participant"
                )

            user = existing_user

        else:
            user = None

        # ==========================================
        # DUPLICATE PASSPORT CHECK
        # ==========================================

        if passport_hash:

            existing_passport = (
                await db.execute(
                    select(models.PassportDetails).where(
                        models.PassportDetails.passport_hash
                        == passport_hash
                    )
                )
            ).scalars().first()

            if existing_passport:
                raise HTTPException(
                    400,
                    "Passport already exists"
                )

        # ==========================================
        # PASSWORD AND USER CREATION
        # ==========================================

        raw_password = (
            passportNumber
            if passport_required
            else mobileNumber
)

        if user is None:

            user = models.User(
                full_name=fullName,

                email=encrypt_data(email),
                email_hash=email_hash,

                mobile_code=mobileCode,
                mobile_number=encrypt_data(
                    mobileNumber
                ),
                mobile_hash=mobile_hash,

                whatsapp_code=whatsappCode,
                whatsapp_number=encrypt_data(
                    whatsappNumber
                ),
                whatsapp_hash=whatsapp_hash,

                password=hash_password(raw_password)
            )

            db.add(user)
            await db.flush()

        # ==========================================
        # SAVE PARTICIPANT PHOTOGRAPH
        # ==========================================

        photo_path = await save_file(
            photoFile,
            "participant",
            "photos"
        )

        saved_files.append(photo_path)

        # ==========================================
        # CREATE PARTICIPANT
        # ==========================================

        participant = models.Participant(

            user_id=user.id,

            participant_category_id=category.id,

            photo_path=photo_path,

            dob=dob,
            gender=gender,

            permanent_address=permanentAddress,

            current_responsibility=currentResponsibility,

            pranth_id=pranth.id,
            country_id=country.id,

            visa_required=final_visa_required,

            approval_status="Pending"
        )

        db.add(participant)
        await db.flush()

        # ==========================================
        # CREATE PASSPORT DETAILS
        # ==========================================

        if passport_required:

            passport_path = await save_file(
                passportFile,
                "participant",
                "passports"
            )

            saved_files.append(passport_path)

            passport = models.PassportDetails(

                participant_id=participant.id,

                passport_number=encrypt_data(
                    passportNumber
                ),

                passport_hash=passport_hash,

                date_of_issue=dateOfIssue,

                date_of_expiry=dateOfExpiry,

                place_of_issue=placeOfIssue,

                file_path=passport_path
            )

            db.add(passport)

        # ==========================================
        # CREATE PENDING VISA RECORD
        # ==========================================

        if final_visa_required:

            visa_entry = models.VisaDetails(

                participant_id=participant.id,

                visa_status="Pending",

                file_path=None,

                agency=None,

                locality=None
            )

            db.add(visa_entry)

        # ==========================================
        # COMMIT TRANSACTION
        # ==========================================

        await db.commit()

    except Exception as exc:

        await db.rollback()

        # Delete uploaded files if registration fails

        for file_path in saved_files:

            if file_path:
                try:
                    Path(file_path).unlink(
                        missing_ok=True
                    )
                except OSError:
                    logger.exception(
                        "Failed to clean up registration file"
                    )

        if isinstance(exc, HTTPException):
            raise

        if isinstance(exc, IntegrityError):
            raise HTTPException(
                409,
                "Registration conflicts with an existing record"
            ) from exc

        logger.exception(
            "Participant registration failed"
        )

        raise HTTPException(
            500,
            "Registration failed. Please try again."
        ) from exc

    # ==========================================
    # SEND REGISTRATION EMAIL AFTER COMMIT
    # ==========================================

    background_tasks.add_task(

        send_p_registration_email,

        email_to=email,

        full_name=fullName,

        password=(
            raw_password
            if not existing_user
            else "Use your existing login password"
        )
    )

    return {
        "message": "Registration successful",
        "approval_status": "Pending"
    }

@router.get("/dashboard")
async def participant_dashboard(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:

        # =========================
        # AUTH CHECK
        # =========================
        if not user_data:
            raise HTTPException(
                status_code=401,
                detail="Not authenticated"
            )

        if not user_data.participant:
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        user_id = user_data.id

        # =========================
        # FETCH USER
        # =========================
        result = await db.execute(
            select(models.User)
            .options(
                selectinload(models.User.participant)
                .selectinload(models.Participant.visa),

                selectinload(models.User.participant)
                .selectinload(models.Participant.accompanying)
            )
            .where(models.User.id == user_id)
        )

        user = result.scalars().first()

        if not user or not user.participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )

        participant = user.participant

        # =========================
        # ACCOMPANY COUNT
        # =========================
        accompany_count = (
            len(participant.accompanying)
            if participant.accompanying
            else 0
        )

        # =========================
        # PROFILE COMPLETION
        # =========================
        completion = calculate_profile_completion(
            user,
            participant
        )

        # =========================
        # SYSTEM UPDATES
        # =========================
        updates_result = await db.execute(
            select(models.SystemUpdates)
        )

        updates = updates_result.scalars().first()

        # =========================
        # DEFAULT FALLBACKS
        # =========================
        announcement_title = None
        announcement_content = None
        announcement_date = None

        agenda_title = None
        agenda_content = None
        agenda_date = None

        google_meet_link = None
        meet_date = None
        meet_time = None

        # =========================
        # LOAD UPDATE DATA
        # =========================
        if updates:

            announcement_title = updates.announcement_title
            announcement_content = updates.announcement_content

            announcement_date = (
                updates.updated_at
                if updates.updated_at
                else updates.created_at
            )

            agenda_title = updates.agenda_title
            agenda_content = updates.agenda_content

            agenda_date = (
                updates.updated_at
                if updates.updated_at
                else updates.created_at
            )

            google_meet_link = updates.google_meet_link
            meet_date = updates.meet_date
            meet_time = updates.meet_time

        # =========================
        # RESPONSE
        # =========================
        return {

            # USER
            "badge_id": user.badge_id,
            "photo_path": participant.photo_path,

            # PROFILE
            "profile_completion": completion,

            # ACCOMPANY
            "accompany": {
                "count": accompany_count
            },

            # VIEWER ACCESS
            "pranth_viewer": participant.pranth_viewer,
            "arab_viewer": participant.arab_viewer,

            # ANNOUNCEMENT
            "announcement_title": announcement_title,
            "announcement_content": announcement_content,
            "announcement_date": announcement_date,

            # AGENDA
            "agenda_title": agenda_title,
            "agenda_content": agenda_content,
            "agenda_date": agenda_date,

            # MEET
            "google_meet_link": google_meet_link,
            "meet_date": meet_date,
            "meet_time": meet_time,

            # PLACEHOLDERS
            "travel": {},
            "accommodation": {},
            "transport": {}
        }

    except HTTPException:
        raise

    except Exception as e:

        await db.rollback()

        print("PARTICIPANT DASHBOARD ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.get("/profile")
async def get_profile(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy.orm import selectinload

    # =========================
    # 🔐 AUTH CHECK
    # =========================
    if not user_data:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # ✅ ROLE CHECK (based on your schema)
    if not user_data.participant:
        raise HTTPException(status_code=403, detail="Access denied")

    user_id = user_data.id  # ✅ FIXED

    # =========================
    # 🔍 FETCH USER + RELATIONS
    # =========================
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
        raise HTTPException(status_code=404, detail="Participant not found")

    p = user.participant

    # =========================
    # 📤 RESPONSE
    # =========================
    return {
        # --- NON EDITABLE ---
        "fullName": user.full_name,
        "email": decrypt_data(user.email),

        "dob": p.dob,
        "gender": p.gender,
        "country": p.country.name if p.country else None,
        "pranth": p.pranth.name if p.pranth else None,
        "category": p.category.name if p.category else None,

        "profilePhoto": p.photo_path,

        # --- EDITABLE ---
        "mobileNumber": decrypt_data(user.mobile_number),
        "whatsappNumber": decrypt_data(user.whatsapp_number),

        "currentResponsibility": p.current_responsibility,
        "permanentAddress": p.permanent_address

        # "emergencyContactName": p.emergency_contact_name,
        # "emergencyRelation": p.emergency_relation,
        # "emergencyMobileNumber": p.emergency_contact_number,

        # "hasFoodPreference": p.food_preferences,
        # "foodPreference": p.remarks,
        # "medicalNotes": p.medical_notes
    }

@router.post("/profile/update")
async def update_profile(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),

    mobileNumber: str = Form(...),
    whatsappNumber: str = Form(...),
    currentResponsibility: str = Form(...),
    permanentAddress: str = Form(...),
    profilePhoto: UploadFile | None = File(None),

    # emergencyContactName: str = Form(...),
    # emergencyRelation: str = Form(...),
    # emergencyMobileNumber: str = Form(...),

    # hasFoodPreference: str = Form(...),
    # foodPreference: str = Form(None),
    # medicalNotes: str = Form(None),
):
    try:
        # =========================
        # 🔐 AUTH CHECK
        # =========================
        if not user_data:
            raise HTTPException(status_code=401, detail="Not authenticated")

        if not user_data.participant:
            raise HTTPException(status_code=403, detail="Access denied")

        user_id = user_data.id  # ✅ FIXED

        # =========================
        # 🔍 FETCH USER
        # =========================
        result = await db.execute(
            select(models.User)
            .options(selectinload(models.User.participant))
            .where(models.User.id == user_id)
        )

        user = result.scalars().first()

        if not user or not user.participant:
            raise HTTPException(status_code=404, detail="Participant not found")

        participant = user.participant

        # =========================
        # 🔐 VALIDATIONS
        # =========================

        if not re.match(r"^\d{7,15}$", mobileNumber):
            raise HTTPException(status_code=400, detail="Invalid mobile number")

        if not re.match(r"^\d{7,15}$", whatsappNumber):
            raise HTTPException(status_code=400, detail="Invalid whatsapp number")

        if not re.match(r"^[A-Za-z\s]+$", currentResponsibility):
            raise HTTPException(status_code=400, detail="Invalid responsibility")
        
        if not re.match(r"^[A-Za-z0-9\s,./#()\-]+$", permanentAddress):
            raise HTTPException(status_code=400, detail="Invalid permanent address")
              

        # =========================
        # 🔐 HASH FOR DUPLICATE CHECK
        # =========================
        new_mobile_hash = hash_for_search(mobileNumber)
        new_whatsapp_hash = hash_for_search(whatsappNumber)

        # Mobile duplicate
        existing_mobile = await db.execute(
            select(models.User).where(models.User.mobile_hash == new_mobile_hash)
        )
        mobile_user = existing_mobile.scalars().first()

        if mobile_user and mobile_user.id != user.id:
            raise HTTPException(status_code=400, detail="Mobile number already exists")

        # WhatsApp duplicate
        existing_whatsapp = await db.execute(
            select(models.User).where(models.User.whatsapp_hash == new_whatsapp_hash)
        )
        whatsapp_user = existing_whatsapp.scalars().first()

        if whatsapp_user and whatsapp_user.id != user.id:
            raise HTTPException(status_code=400, detail="WhatsApp number already exists")

        # =========================
        # 🔐 UPDATE USER
        # =========================
        user.mobile_number = encrypt_data(mobileNumber)
        user.mobile_hash = new_mobile_hash

        user.whatsapp_number = encrypt_data(whatsappNumber)
        user.whatsapp_hash = new_whatsapp_hash

        # =========================
        # 🧾 UPDATE PARTICIPANT
        # =========================
        participant.current_responsibility = currentResponsibility
        participant.permanent_address = permanentAddress
        # =========================
        # 📸 UPDATE PROFILE PHOTO
        # =========================

        if profilePhoto:

            allowed_types = [
                "image/jpeg",
                "image/png",
                "image/jpg"
            ]

            if profilePhoto.content_type not in allowed_types:
                raise HTTPException(
                    status_code=400,
                    detail="Only JPG and PNG images allowed"
                )


            # delete old photo
            if participant.photo_path:
                old_path = participant.photo_path

                if os.path.exists(old_path):
                    os.remove(old_path)


            extension = profilePhoto.filename.split(".")[-1]

            filename = f"{uuid.uuid4()}.{extension}"

            file_path = os.path.join(
                PROFILE_UPLOAD_DIR,
                filename
            )


            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(
                    profilePhoto.file,
                    buffer
                )


            participant.photo_path = file_path        

        # participant.emergency_contact_name = emergencyContactName
        # participant.emergency_relation = emergencyRelation
        # participant.emergency_contact_number = emergencyMobileNumber

        # participant.food_preferences = hasFoodPreference
        # participant.remarks = foodPreference
        # participant.medical_notes = medicalNotes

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
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/download-visa/{filename}")
async def download_visa(filename: str):
    # 1. Construct the full path
    # Securely join paths to prevent "directory traversal" attacks
    file_path = UPLOAD_DIR1 / filename

    # 2. Check if the file exists on the server
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    # 3. Return the FileResponse
    return FileResponse(
        path=file_path,
        filename=f"Visa_{filename}", # The name the user sees in their browser
        media_type="application/pdf" # Tells the browser it's a PDF
    )

@router.get("/view-access")
async def view_participants_access(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # =========================
    # 🔒 VALIDATE PARTICIPANT
    # =========================
    if not current_user or not current_user.participant:
        raise HTTPException(403, "Participant access required")

    result = await db.execute(
    select(models.Participant)
    .where(models.Participant.user_id == current_user.id)
)

    participant = result.scalars().first()

    # =========================
    # 🔍 CHECK ACCESS TYPE
    # =========================
    if not participant.pranth_viewer and not participant.arab_viewer:
        raise HTTPException(403, "No viewing permissions assigned")

    # =========================
    # 📥 FETCH DATA
    # =========================
    query = (
        select(models.Participant)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.pranth),
            selectinload(models.Participant.visa),
            selectinload(models.Participant.accompanying)
        )
        .where(models.Participant.approval_status == "Approved")
    )

    # 🔥 APPLY FILTER
    if participant.pranth_viewer:
        query = query.where(
            models.Participant.pranth_id == participant.pranth_id
        )

    result = await db.execute(query)
    participants = result.scalars().all()

    # =========================
    # 🔹 BUILD RESPONSE
    # =========================
    data = []

    for p in participants:
        u = p.user

        data.append({
            "full_name": u.full_name if u else None,
            "profile_photo": p.photo_path,
            "badge_id": u.badge_id if u else None,
            "pranth": p.pranth.name if p.pranth else None,
            "current_responsibility": p.current_responsibility if p.current_responsibility else None
            # "visa_status": p.visa.visa_status if p.visa else "Pending",
            # "accompany_count": len(p.accompanying) if p.accompanying else 0,
            # "accommodation_status": None,  # ⚠️ not in DB yet
            # "transportation_status": None  # ⚠️ not in DB yet
        })

    # =========================
    # 🔥 GROUPING FOR ARAB VIEW
    # =========================
    if participant.arab_viewer:
        grouped = {}

        for item in data:
            pranth = item["pranth"] or "Unknown"

            if pranth not in grouped:
                grouped[pranth] = []

            grouped[pranth].append(item)

        return {
            "type": "arab_view",
            "data": grouped
        }

    # =========================
    # 🔥 PRANTH VIEW RESPONSE
    # =========================
    return {
        "type": "pranth_view",
        "data": data
    }
