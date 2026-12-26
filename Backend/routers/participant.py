import models
import magic
import random
import re
import os
import shutil
import uuid
import logging

from fastapi import APIRouter, Form, UploadFile, HTTPException, File, Depends, BackgroundTasks
from fastapi.responses import FileResponse
from utils.security import decrypt_data, encrypt_data, hash_for_search, hash_password, verify_password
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
from utils.file_paths import resolve_upload_path
from routers.private_files import authorize_private_file

from sqlalchemy.exc import IntegrityError

from file_validator import (
    validate_file as validate_registration_file,
    ALLOWED_PHOTO_TYPES,
    ALLOWED_DOCUMENT_TYPES
)
router = APIRouter(prefix="/participant", tags=["Participant"])
logger = logging.getLogger(__name__)

ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]
MAX_FILE_SIZE = 2 * 1024 * 1024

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

    # ==========================================
    # FOOD PREFERENCE COMPLETION
    # ==========================================

    food_preference_completed = (

        participant.has_food_preference is False

        or (

            participant.has_food_preference is True

            and bool(participant.food_preferences)
        )
    )

    # ==========================================
    # REQUIRED PROFILE FIELDS
    # ==========================================

    required_fields = [

        # USER DETAILS

        bool(user.full_name),

        bool(user.email),

        bool(user.mobile_number),

        bool(user.whatsapp_number),

        # PARTICIPANT DETAILS

        bool(participant.dob),

        bool(participant.gender),

        bool(participant.country_id),

        bool(participant.pranth_id),

        bool(participant.participant_category_id),

        bool(participant.photo_path),

        bool(participant.current_responsibility),

        bool(participant.permanent_address),

        # EMERGENCY CONTACT

        bool(participant.emergency_contact_name),

        bool(participant.emergency_relation),

        bool(participant.emergency_contact_number),

        # HEALTH AND PREFERENCES

        food_preference_completed
    ]

    total_fields = len(required_fields)

    completed_fields = sum(required_fields)

    percentage = int(

        (completed_fields / total_fields) * 100
    )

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
    email = email.strip().lower()
    mobileCode = mobileCode.strip()
    mobileNumber = mobileNumber.strip()
    whatsappCode = whatsappCode.strip()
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
                select(models.User)
                .where(
                    (models.User.email_hash == email_hash)
                    |
                    (models.User.mobile_hash == mobile_hash)
                    |
                    (models.User.whatsapp_hash == whatsapp_hash)
                )
                .order_by(models.User.id)
                .with_for_update()
            )
        ).scalars().all()

        existing_user = None

        user = None

        if existing_users:

            # Check conflicting accounts

            if len(existing_users) > 1:

                raise HTTPException(
                    status_code=409,
                    detail="Contact details conflict with existing accounts"
                )

            existing_user = existing_users[0]

            # Check whether the contact details match

            if not is_same_identity(
                existing_user,
                email_hash,
                mobile_hash,
                whatsapp_hash,
                mobileCode,
                whatsappCode
            ):

                raise HTTPException(
                    status_code=409,
                    detail=(
                        "Email, mobile number, WhatsApp number "
                        "or country codes do not match the "
                        "existing registered account"
                    )
                )

            # Check blocked account

            if existing_user.is_blacklisted:

                raise HTTPException(
                    status_code=403,
                    detail="Registration is not permitted for this account"
                )

            # ==========================================
            # CHECK EXISTING PARTICIPANT
            # ==========================================

            existing_participant = (
                await db.execute(
                    select(models.Participant)
                    .where(
                        models.Participant.user_id
                        == existing_user.id
                    )
                )
            ).scalars().first()

            if existing_participant:

                raise HTTPException(
                    status_code=409,
                    detail="Already registered as participant"
                )

            # ==========================================
            # CHECK EXISTING VOLUNTEER
            # ==========================================

            existing_volunteer = (
                await db.execute(
                    select(models.Volunteer)
                    .options(
                        selectinload(models.Volunteer.role)
                    )
                    .where(
                        models.Volunteer.user_id
                        == existing_user.id
                    )
                )
            ).scalars().first()

            if (
                not existing_volunteer
                or not existing_volunteer.role
                or existing_volunteer.role.role_name not in [
                    "Team Member",
                    "Team Lead"
                ]
            ):

                raise HTTPException(
                    status_code=409,
                    detail="Email is already registered"
                )

            # ==========================================
            # REUSE EXISTING VOLUNTEER ACCOUNT
            # ==========================================

            user = existing_user

            fullName = existing_user.full_name

        else:

            # Completely new participant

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
        raw_password = None

        if user is None:

            # Generate password only for a new user

            raw_password = (
                passportNumber
                if passport_required
                else mobileNumber
            )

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

        # If user already exists, retain their
        # existing password and contact details.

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

                    resolve_upload_path(
                        file_path
                    ).unlink(
                        missing_ok=True
                    )

                except (ValueError, OSError, RuntimeError):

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
            "Use your existing volunteer login password"
            if existing_user is not None
            else raw_password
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
            # VISA DETAILS
            "visa": {
                "required": participant.visa_required,

                "status": (
                    (participant.visa.visa_status or "Pending")
                    if participant.visa_required and participant.visa
                    else "Pending"
                    if participant.visa_required
                    else "Not Required"
                    if participant.visa_required is False
                    else "Not Set"
                ),

                "file_path": (
                    participant.visa.file_path
                    if participant.visa_required and participant.visa
                    else None
                ),

                "updated_at": (
                    participant.visa.updated_at
                    if participant.visa_required and participant.visa
                    else None
                )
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

    # ==========================================
    # AUTHENTICATION
    # ==========================================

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

    # ==========================================
    # FETCH USER AND PARTICIPANT
    # ==========================================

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
            .selectinload(models.Participant.pranth)
        )

        .where(
            models.User.id == user_data.id
        )
    )

    user = result.scalars().first()

    if not user or not user.participant:

        raise HTTPException(
            status_code=404,
            detail="Participant not found"
        )

    p = user.participant

    # ==========================================
    # PROFILE RESPONSE
    # ==========================================

    return {

        # NON-EDITABLE DETAILS

        "fullName": user.full_name,

        "email": decrypt_data(user.email),

        "dob": p.dob,

        "gender": p.gender,

        "country": (
            p.country.name
            if p.country else None
        ),

        "pranth": (
            p.pranth.name
            if p.pranth else None
        ),

        "category": (
            p.category.name
            if p.category else None
        ),

        "profilePhoto": p.photo_path,

        # CONTACT DETAILS

        "mobileNumber": decrypt_data(
            user.mobile_number
        ),

        "whatsappNumber": decrypt_data(
            user.whatsapp_number
        ),

        "currentResponsibility":
            p.current_responsibility,

        "permanentAddress":
            p.permanent_address,

        # EMERGENCY CONTACT

        "emergencyContactName": (
            decrypt_data(p.emergency_contact_name)
            if p.emergency_contact_name else ""
        ),

        "emergencyRelation": (
            decrypt_data(p.emergency_relation)
            if p.emergency_relation else ""
        ),

        "emergencyMobileNumber": (
            decrypt_data(p.emergency_contact_number)
            if p.emergency_contact_number else ""
        ),

        # HEALTH AND FOOD PREFERENCES

        "hasFoodPreference": (
            "Yes"
            if p.has_food_preference is True
            else "No"
            if p.has_food_preference is False
            else ""
        ),

        "foodPreference": (
            decrypt_data(p.food_preferences)
            if p.food_preferences else ""
        ),

        "medicalNotes": (
            decrypt_data(p.medical_notes)
            if p.medical_notes else ""
        )
    }


@router.post("/profile/update")
async def update_profile(

    user_data: models.User = Depends(get_current_user),

    db: AsyncSession = Depends(get_db),

    # EXISTING CONTACT DETAILS

    mobileNumber: str = Form(...),

    whatsappNumber: str = Form(...),

    currentResponsibility: str = Form(...),

    permanentAddress: str = Form(...),

    # EMERGENCY CONTACT

    emergencyContactName: str = Form(...),

    emergencyRelation: str = Form(...),

    emergencyMobileNumber: str = Form(...),

    # HEALTH AND FOOD PREFERENCES

    hasFoodPreference: str = Form(...),

    foodPreference: str | None = Form(None),

    medicalNotes: str | None = Form(None),

    # PROFILE PHOTO

    profilePhoto: UploadFile | None = File(None)
):

    new_photo_path = None

    old_photo_path = None

    try:

        # ==========================================
        # 1. AUTHENTICATION
        # ==========================================

        if not user_data:

            raise HTTPException(
                401,
                "Not authenticated"
            )

        if not user_data.participant:

            raise HTTPException(
                403,
                "Access denied"
            )

        # ==========================================
        # 2. FETCH USER
        # ==========================================

        result = await db.execute(

            select(models.User)

            .options(
                selectinload(models.User.participant)
            )

            .where(
                models.User.id == user_data.id
            )
        )

        user = result.scalars().first()

        if not user or not user.participant:

            raise HTTPException(
                404,
                "Participant not found"
            )

        participant = user.participant

        # ==========================================
        # 3. NORMALIZE INPUTS
        # ==========================================

        mobileNumber = mobileNumber.strip()

        whatsappNumber = whatsappNumber.strip()

        currentResponsibility = (
            currentResponsibility.strip()
        )

        permanentAddress = permanentAddress.strip()

        emergencyContactName = (
            emergencyContactName.strip()
        )

        emergencyRelation = (
            emergencyRelation.strip()
        )

        emergencyMobileNumber = re.sub(

            r"[\s()-]",

            "",

            emergencyMobileNumber.strip()
        )

        hasFoodPreference = (
            hasFoodPreference.strip()
        )

        foodPreference = (
            foodPreference or ""
        ).strip()

        medicalNotes = (
            medicalNotes or ""
        ).strip()

        # ==========================================
        # 4. CONTACT DETAILS VALIDATION
        # ==========================================

        if not re.fullmatch(
            r"[0-9]{7,15}",
            mobileNumber
        ):

            raise HTTPException(
                400,
                "Invalid mobile number"
            )

        if not re.fullmatch(
            r"[0-9]{7,15}",
            whatsappNumber
        ):

            raise HTTPException(
                400,
                "Invalid WhatsApp number"
            )

        if not currentResponsibility:

            raise HTTPException(
                400,
                "Current responsibility is required"
            )

        if not re.fullmatch(
            r"[A-Za-z\s]+",
            currentResponsibility
        ):

            raise HTTPException(
                400,
                "Invalid current responsibility"
            )

        if len(currentResponsibility) > 200:

            raise HTTPException(
                400,
                "Responsibility cannot exceed 200 characters"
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

        # ==========================================
        # 5. EMERGENCY CONTACT VALIDATION
        # ==========================================

        if not emergencyContactName:

            raise HTTPException(
                400,
                "Emergency contact name is required"
            )

        if len(emergencyContactName) > 200:

            raise HTTPException(
                400,
                "Emergency contact name is too long"
            )

        if not emergencyRelation:

            raise HTTPException(
                400,
                "Emergency contact relationship is required"
            )

        if len(emergencyRelation) > 100:

            raise HTTPException(
                400,
                "Emergency contact relationship is too long"
            )

        if not re.fullmatch(
            r"\+[1-9][0-9]{6,14}",
            emergencyMobileNumber
        ):

            raise HTTPException(

                400,

                "Enter a valid emergency phone number "
                "with international country code"
            )

        # ==========================================
        # 6. FOOD PREFERENCE VALIDATION
        # ==========================================

        if hasFoodPreference not in {"Yes", "No"}:

            raise HTTPException(

                400,

                "Please specify whether you have "
                "a specific food preference"
            )

        final_food_preference = (
            hasFoodPreference == "Yes"
        )

        if final_food_preference:

            if not foodPreference:

                raise HTTPException(

                    400,

                    "Please specify your food preference"
                )

            if len(foodPreference) > 200:

                raise HTTPException(

                    400,

                    "Food preference cannot exceed "
                    "200 characters"
                )

        else:

            # Clear any previously stored preference
            # when the participant selects No.

            foodPreference = ""

        # ==========================================
        # 7. MEDICAL NOTES VALIDATION
        # ==========================================

        if len(medicalNotes) > 2000:

            raise HTTPException(

                400,

                "Medical notes cannot exceed "
                "2000 characters"
            )

        # ==========================================
        # 8. PHOTO VALIDATION
        # ==========================================

        if profilePhoto:

            await validate_registration_file(

                profilePhoto,

                ALLOWED_PHOTO_TYPES
            )

        # ==========================================
        # 9. HASH CONTACT INFORMATION
        # ==========================================

        new_mobile_hash = hash_for_search(
            mobileNumber
        )

        new_whatsapp_hash = hash_for_search(
            whatsappNumber
        )

        # ==========================================
        # 10. CHECK DUPLICATE MOBILE NUMBER
        # ==========================================

        result = await db.execute(

            select(models.User.id)

            .where(

                models.User.mobile_hash
                == new_mobile_hash,

                models.User.id != user.id
            )
        )

        if result.scalars().first() is not None:

            raise HTTPException(
                409,
                "Mobile number already exists"
            )

        # ==========================================
        # 11. CHECK DUPLICATE WHATSAPP NUMBER
        # ==========================================

        result = await db.execute(

            select(models.User.id)

            .where(

                models.User.whatsapp_hash
                == new_whatsapp_hash,

                models.User.id != user.id
            )
        )

        if result.scalars().first() is not None:

            raise HTTPException(
                409,
                "WhatsApp number already exists"
            )

        # ==========================================
        # 12. UPDATE USER
        # ==========================================

        user.mobile_number = encrypt_data(
            mobileNumber
        )

        user.mobile_hash = new_mobile_hash

        user.whatsapp_number = encrypt_data(
            whatsappNumber
        )

        user.whatsapp_hash = new_whatsapp_hash

        # ==========================================
        # 13. UPDATE PARTICIPANT
        # ==========================================

        participant.current_responsibility = (
            currentResponsibility
        )

        participant.permanent_address = (
            permanentAddress
        )

        # ==========================================
        # 14. UPDATE EMERGENCY CONTACT
        # ==========================================

        participant.emergency_contact_name = (

            encrypt_data(emergencyContactName)
        )

        participant.emergency_relation = (

            encrypt_data(emergencyRelation)
        )

        participant.emergency_contact_number = (

            encrypt_data(emergencyMobileNumber)
        )

        # ==========================================
        # 15. UPDATE HEALTH AND FOOD PREFERENCES
        # ==========================================

        participant.has_food_preference = (
            final_food_preference
        )

        participant.food_preferences = (

            encrypt_data(foodPreference)

            if final_food_preference

            else None
        )

        participant.medical_notes = (

            encrypt_data(medicalNotes)

            if medicalNotes

            else None
        )

        # ==========================================
        # 16. UPDATE PROFILE PHOTO
        # ==========================================

        if profilePhoto:

            old_photo_path = participant.photo_path

            new_photo_path = await save_file(

                profilePhoto,

                "participant",

                "photos"
            )

            participant.photo_path = new_photo_path

        # ==========================================
        # 17. CALCULATE PROFILE COMPLETION
        # ==========================================

        completion = calculate_profile_completion(

            user,

            participant
        )

        # ==========================================
        # 18. COMMIT TRANSACTION
        # ==========================================

        await db.commit()

    except Exception as exc:

        await db.rollback()

        # Delete newly uploaded photo if
        # the database update fails.

        if new_photo_path:

            try:

                Path(new_photo_path).unlink(
                    missing_ok=True
                ).unlink(
                    missing_ok=True
                )

            except (ValueError, OSError, RuntimeError):

                logger.exception(
                    "Failed to clean up profile photograph"
                )

        if isinstance(exc, HTTPException):

            raise

        if isinstance(exc, IntegrityError):

            raise HTTPException(

                409,

                "Profile information conflicts "
                "with an existing account"
            ) from exc

        logger.error(
            "Participant profile update failed: %s",
            type(exc).__name__
        )

        raise HTTPException(

            500,

            "Unable to update profile. Please try again."

        ) from exc

    
    # ==========================================
    # DELETE OLD PHOTO AFTER SUCCESSFUL COMMIT
    # ==========================================

    if (
        old_photo_path
        and new_photo_path
        and old_photo_path != new_photo_path
    ):

        try:

            resolve_upload_path(
                old_photo_path
            ).unlink(
                missing_ok=True
            )

        except (ValueError, OSError, RuntimeError):

            logger.warning(
                "Unable to remove old profile photo"
            )



# ==========================================
# SECURE PARTICIPANT VISA DOWNLOAD
# ==========================================

@router.get("/download-visa/{filename}")
async def download_visa(

    filename: str,

    user_data: models.User = Depends(
        get_current_user
    ),

    db: AsyncSession = Depends(get_db)
):

    relative_path = (

        f"private_uploads/participant/visas/{filename}"
    )

    file_path = await authorize_private_file(

        relative_path,

        user_data,

        db
    )

    return FileResponse(

        path=file_path,

        filename=f"Visa_{file_path.name}",

        content_disposition_type="attachment",

        headers={

            "Cache-Control": "private, no-store",

            "X-Content-Type-Options": "nosniff"

        }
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
