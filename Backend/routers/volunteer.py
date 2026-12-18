import re
import logging
import models

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from utils.file_paths import resolve_upload_path
from pydantic import EmailStr, TypeAdapter

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Form,
    File,
    UploadFile,
    BackgroundTasks
)

from utils.security import (
    encrypt_data,
    hash_for_search,
    hash_password
)

from utils.file_handler import save_file

from file_validator import (
    validate_file,
    ALLOWED_PHOTO_TYPES
)

from routers.master_data import get_settings

from email_utils import send_v_registration_email

from database import get_db


router = APIRouter(
    prefix="/volunteer",
    tags=["Volunteer"]
)

logger = logging.getLogger(__name__)


# ==========================================
# CHECK EXISTING USER IDENTITY
# ==========================================

def is_same_identity(
    user,
    email_hash,
    mobile_hash,
    whatsapp_hash,
    mobileCode,
    whatsappCode
):

    return (

        user.email_hash == email_hash

        and user.mobile_hash == mobile_hash

        and user.whatsapp_hash == whatsapp_hash

        and user.mobile_code == mobileCode

        and user.whatsapp_code == whatsappCode
    )


# ==========================================
# VOLUNTEER REGISTRATION
# ==========================================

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

    saved_files = []

    # ==========================================
    # 1. NORMALIZE INPUTS
    # ==========================================

    fullName = fullName.strip().upper()

    email = email.strip().lower()

    mobileCode = mobileCode.strip()

    mobileNumber = mobileNumber.strip()

    whatsappCode = whatsappCode.strip()

    whatsappNumber = whatsappNumber.strip()

    vibhag = vibhag.strip()

    bhag = bhag.strip()

    yoga = yoga.strip()

    # ==========================================
    # 2. PERSONAL DETAILS VALIDATION
    # ==========================================

    if not fullName or not re.fullmatch(
        r"[A-Z\s]+",
        fullName
    ):

        raise HTTPException(
            400,
            "Full name must contain letters only"
        )

    if len(fullName) > 200:

        raise HTTPException(
            400,
            "Full name cannot exceed 200 characters"
        )

    # Validate email

    try:

        TypeAdapter(EmailStr).validate_python(email)

    except Exception:

        raise HTTPException(
            400,
            "Invalid email address"
        )

    # Validate mobile number

    if not re.fullmatch(
        r"\d{7,15}",
        mobileNumber
    ):

        raise HTTPException(
            400,
            "Mobile number must contain 7-15 digits"
        )

    # Validate WhatsApp number

    if not re.fullmatch(
        r"\d{7,15}",
        whatsappNumber
    ):

        raise HTTPException(
            400,
            "WhatsApp number must contain 7-15 digits"
        )

    # Validate calling code format

    if not re.fullmatch(
        r"\+[1-9]\d{0,2}",
        mobileCode
    ):

        raise HTTPException(
            400,
            "Invalid mobile country code"
        )

    if not re.fullmatch(
        r"\+[1-9]\d{0,2}",
        whatsappCode
    ):

        raise HTTPException(
            400,
            "Invalid WhatsApp country code"
        )

    # Validate Yoga

    if not yoga or not re.fullmatch(
        r"[A-Za-z\s]+",
        yoga
    ):

        raise HTTPException(
            400,
            "Yoga must contain only letters and spaces"
        )

    if len(yoga) > 50:

        raise HTTPException(
            400,
            "Yoga cannot exceed 50 characters"
        )

    # Validate password

    if not password or len(password) < 8:

        raise HTTPException(
            400,
            "Password must contain at least 8 characters"
        )

    if len(password.encode("utf-8")) > 72:

        raise HTTPException(
            400,
            "Password cannot exceed 72 bytes"
        )

    # ==========================================
    # 3. VALIDATE PHOTOGRAPH
    # ==========================================

    await validate_file(

        photo,

        ALLOWED_PHOTO_TYPES
    )

    try:

        # ==========================================
        # 4. LOCK REGISTRATION CONFIGURATION
        # ==========================================

        await get_settings(
            db,
            lock=True
        )

        # ==========================================
        # 5. VALIDATE ACTIVE VIBHAG
        # ==========================================

        vibhag_obj = (

            await db.execute(

                select(models.Vibhag)

                .where(

                    models.Vibhag.name == vibhag,

                    models.Vibhag.is_active.is_(True)
                )
            )

        ).scalars().first()

        if not vibhag_obj:

            raise HTTPException(
                400,
                "Invalid or inactive Vibhag"
            )

        # ==========================================
        # 6. VALIDATE ACTIVE BHAG
        # ==========================================

        bhag_obj = (

            await db.execute(

                select(models.Bhag)

                .where(

                    models.Bhag.name == bhag,

                    models.Bhag.is_active.is_(True)
                )
            )

        ).scalars().first()

        if not bhag_obj:

            raise HTTPException(
                400,
                "Invalid or inactive Bhag"
            )

        # ==========================================
        # 7. VERIFY VIBHAG-BHAG RELATIONSHIP
        # ==========================================

        if bhag_obj.vibhag_id != vibhag_obj.id:

            raise HTTPException(

                400,

                "Selected Bhag does not belong "
                "to the selected Vibhag"
            )

        # ==========================================
        # 8. VALIDATE ACTIVE COUNTRY CALLING CODES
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
        # 9. FETCH DEFAULT VOLUNTEER ROLE
        # ==========================================

        role_obj = (

            await db.execute(

                select(models.Role)

                .where(

                    models.Role.role_name == "Team Member"
                )
            )

        ).scalars().first()

        if not role_obj:

            raise HTTPException(
                503,
                "Volunteer role is not configured"
            )

        # ==========================================
        # 10. HASH CONTACT INFORMATION
        # ==========================================

        email_hash = hash_for_search(email)

        mobile_hash = hash_for_search(
            mobileNumber
        )

        whatsapp_hash = hash_for_search(
            whatsappNumber
        )

        # ==========================================
        # 11. CHECK EXISTING USERS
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
            )

        ).scalars().all()

        existing_user = None

        if existing_users:

            if len(existing_users) > 1:

                raise HTTPException(

                    409,

                    "Contact details conflict with "
                    "existing accounts"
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
                    409,
                    "Email, mobile or WhatsApp number "
                    "already exists"
                )

            if existing_user.is_blacklisted:

                raise HTTPException(
                    403,
                    "Registration is not permitted "
                    "for this account"
                )

            # Check existing volunteer registration

            existing_volunteer = (

                await db.execute(

                    select(models.Volunteer)

                    .where(

                        models.Volunteer.user_id
                        == existing_user.id
                    )
                )

            ).scalars().first()

            if existing_volunteer:

                raise HTTPException(
                    409,
                    "Already registered as volunteer"
                )

            # Do not overwrite or link an existing
            # account without verifying its ownership.

            raise HTTPException(
                409,
                "An account already exists with these "
                "details. Contact the administrator "
                "to add your volunteer registration."
            )

        # ==========================================
        # 12. CREATE NEW USER
        # ==========================================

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

            password=hash_password(password),

            is_blacklisted=False
        )

        db.add(user)

        await db.flush()

        # ==========================================
        # 13. SAVE VOLUNTEER PHOTOGRAPH
        # ==========================================

        photo_path = await save_file(

            photo,

            "volunteer",

            "photos"
        )

        saved_files.append(photo_path)

        # ==========================================
        # 14. CREATE VOLUNTEER
        # ==========================================

        volunteer = models.Volunteer(

            user_id=user.id,

            photo_path=photo_path,

            vibhag_id=vibhag_obj.id,

            bhag_id=bhag_obj.id,

            yoga=yoga,

            approval_status="Pending",

            role_id=role_obj.id,

            team_id=None
        )

        db.add(volunteer)

        # ==========================================
        # 15. COMMIT TRANSACTION
        # ==========================================

        await db.commit()

    except Exception as exc:

        await db.rollback()

        # Clean up files if registration fails.

       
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
                        "Failed to clean up volunteer photo"
                    )


        if isinstance(exc, HTTPException):

            raise

        if isinstance(exc, IntegrityError):

            raise HTTPException(
                409,
                "Registration conflicts with "
                "an existing record"
            ) from exc

        logger.exception(
            "Volunteer registration failed"
        )

        raise HTTPException(
            500,
            "Volunteer registration failed. "
            "Please try again."
        ) from exc

    # ==========================================
    # 16. SEND EMAIL AFTER SUCCESSFUL COMMIT
    # ==========================================

    background_tasks.add_task(

        send_v_registration_email,

        email,

        fullName
    )

    return {

        "message": (
            "Volunteer registration successful. "
            "Pending admin approval."
        ),

        "approval_status": "Pending"
    }
