
import logging

from fastapi import Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from email_utils import send_visa_notification_email
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

import models

from utils.dependencies import get_current_user
from utils.file_handler import save_file
from utils.file_paths import resolve_upload_path

from routers.private_files import (
    authorize_private_file,
    get_visa_role,
    has_participant_assignment,
    has_accompanying_assignment
)

logger = logging.getLogger(__name__)


# ==========================================
# VISA TEAM LEAD AUTHORIZATION
# ==========================================

async def require_visa_team_lead(
    user: models.User = Depends(get_current_user)
):

    if get_visa_role(user) != "Team Lead":

        raise HTTPException(
            status_code=403,
            detail="Visa Team Lead access required"
        )

    return user


# ==========================================
# VISA TEAM MEMBER AUTHORIZATION
# ==========================================

async def require_visa_team_member(
    user: models.User = Depends(get_current_user)
):

    if get_visa_role(user) != "Team Member":

        raise HTTPException(
            status_code=403,
            detail="Visa Team Member access required"
        )

    return user


# ==========================================
# PREVIEW OR DOWNLOAD PRIVATE FILE
# ==========================================

async def visa_file_response(
    path,
    user,
    db,
    download=False
):

    authorized_path = await authorize_private_file(
        path,
        user,
        db
    )

    return FileResponse(

        path=authorized_path,

        filename=authorized_path.name,

        content_disposition_type=(
            "attachment"
            if download
            else "inline"
        ),

        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        }
    )


# ==========================================
# CLEAN UP FAILED UPLOAD
# ==========================================

def cleanup_uploaded_file(path):

    if not path:
        return

    try:

        resolve_upload_path(path).unlink(
            missing_ok=True
        )

    except (ValueError, OSError, RuntimeError):

        logger.warning(
            "Unable to clean up visa file"
        )


# ==========================================
# SAVE OR REPLACE VISA DOCUMENT
# ==========================================

async def save_visa_document(
    db: AsyncSession,
    user: models.User,
    application_type: str,
    application_id: int,
    visa_file,
    background_tasks: BackgroundTasks
):

    new_file_path = None

    try:

        # ======================================
        # VALIDATE APPLICATION TYPE
        # ======================================

        if application_type not in {
            "participant",
            "accompanying"
        }:

            raise HTTPException(
                400,
                "Invalid application type"
            )

        if application_id <= 0:

            raise HTTPException(
                400,
                "Invalid application ID"
            )

        # ======================================
        # CHECK VISA TEAM ROLE
        # ======================================

        role = get_visa_role(user)

        if role not in {
            "Team Lead",
            "Team Member"
        }:

            raise HTTPException(
                403,
                "Access denied"
            )
        await require_active_visa_application(
                db,
                application_type,
                application_id
            )
        # ======================================
        # CHECK MEMBER ASSIGNMENT
        # ======================================

        if role == "Team Member":

            if application_type == "participant":

                assigned = await has_participant_assignment(
                    db,
                    user.volunteer.id,
                    application_id
                )

            else:

                assigned = await has_accompanying_assignment(
                    db,
                    user.volunteer.id,
                    application_id
                )

            if not assigned:

                raise HTTPException(
                    403,
                    "Application is not assigned to you"
                )

        # ======================================
        # SELECT APPLICATION MODELS
        # ======================================

        if application_type == "participant":

            application_model = models.Participant

            visa_model = models.VisaDetails

            foreign_key = "participant_id"

        else:

            application_model = models.Accompanying

            visa_model = models.AccompanyingVisaDetails

            foreign_key = "accompanying_id"

        # ======================================
        # FETCH AND LOCK APPLICATION
        # ======================================

        result = await db.execute(

            select(application_model)

            .where(
                application_model.id == application_id
            )

            .with_for_update()
        )

        application = result.scalar_one_or_none()

        if application is None:

            raise HTTPException(
                404,
                "Application not found"
            )

        # ======================================
        # FETCH EXISTING VISA DETAILS
        # ======================================

        result = await db.execute(

            select(visa_model)

            .where(

                getattr(visa_model, foreign_key)
                == application_id
            )
        )

        visa = result.scalar_one_or_none()

        # Identify whether this is a replacement
        is_updated = bool(visa and visa.file_path)

        # Identify the participant receiving the email
        if application_type == "participant":

            participant = application

        else:

            participant = await db.get(
                models.Participant,
                application.participant_id
            )

        if not participant:
            raise HTTPException(
                404,
                "Parent participant not found"
            )

        if participant.visa_required is not True:
            raise HTTPException(
                400,
                "Visa is not required for this participant"
            )

        recipient = await db.get(
            models.User,
            participant.user_id
        )

        if not recipient:
            raise HTTPException(
                404,
                "Participant user account not found"
            )

        # Store notification details before committing
        encrypted_email = recipient.email
        recipient_name = recipient.full_name or "Participant"

        applicant_name = (
            recipient_name
            if application_type == "participant"
            else application.full_name or "Accompanying Person"
        )

        # ======================================
        # SAVE VISA TO PRIVATE STORAGE
        # ======================================

        new_file_path = await save_file(

            visa_file,

            application_type,

            "visas"
        )

        # ======================================
        # UPDATE EXISTING VISA
        # ======================================

        if visa:

            visa.file_path = new_file_path

            visa.visa_status = "Approved"

        # ======================================
        # CREATE NEW VISA RECORD
        # ======================================

        else:

            visa = visa_model(

                **{
                    foreign_key: application_id,

                    "file_path": new_file_path,

                    "visa_status": "Approved"
                }
            )

            db.add(visa)

        # ======================================
        # COMMIT
        # ======================================

        await db.commit()

    except Exception as exc:

        await db.rollback()

        cleanup_uploaded_file(new_file_path)

        if isinstance(exc, HTTPException):

            raise

        logger.error(
            "Visa upload failed: %s",
            type(exc).__name__
        )

        raise HTTPException(
            500,
            "Unable to upload visa document"
        ) from exc

    # Schedule notification only after a successful commit
    background_tasks.add_task(
        send_visa_notification_email,
        encrypted_email=encrypted_email,
        full_name=recipient_name,
        applicant_name=applicant_name,
        is_accompanying=(
            application_type == "accompanying"
        ),
        is_updated=is_updated
    )

    return {
        "message": (
            "Visa updated successfully"
            if is_updated
            else "Visa uploaded successfully"
        ),
        "file_path": new_file_path,
        "visa_status": "Approved"
    }

async def require_active_visa_application(
    db: AsyncSession,
    application_type: str,
    application_id: int
):
    query = select(models.Participant)

    if application_type == "participant":
        query = query.where(
            models.Participant.id == application_id
        )

    elif application_type == "accompanying":
        query = query.join(
            models.Accompanying,
            models.Accompanying.participant_id
            == models.Participant.id
        ).where(
            models.Accompanying.id == application_id
        )

    else:
        raise HTTPException(400, "Invalid application type")

    result = await db.execute(
        query
        .with_for_update(of=models.Participant)
        .execution_options(populate_existing=True)
    )

    participant = result.scalars().first()

    if not participant:
        raise HTTPException(404, "Application not found")

    if participant.visa_required is not True:
        raise HTTPException(
            400,
            "Visa is no longer required for this application"
        )

    return participant


