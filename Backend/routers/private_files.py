
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from fastapi.responses import FileResponse

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

import models

from database import get_db
from utils.dependencies import get_current_user

from utils.file_paths import (
    UPLOAD_ROOT,
    ALLOWED_USER_TYPES,
    ALLOWED_FILE_TYPES,
    resolve_upload_path
)


router = APIRouter(
    tags=["Private Files"]
)


# ==========================================
# CHECK ADMIN ACCESS
# ==========================================

def is_admin(user):

    volunteer = user.volunteer

    return bool(
        volunteer
        and volunteer.role
        and volunteer.role.role_name in {
            "Master", "Admin"
        }
        and volunteer.approval_status == "Approved"
        and volunteer.team_id is None
    )


# ==========================================
# CHECK VISA TEAM ROLE
# ==========================================

def get_visa_role(user):

    volunteer = user.volunteer

    if not volunteer:
        return None

    if volunteer.approval_status != "Approved":
        return None

    if not volunteer.team or not volunteer.role:
        return None

    if volunteer.team.name != "Visa":
        return None

    role = volunteer.role.role_name

    if role not in {
        "Team Lead",
        "Team Member"
    }:
        return None

    return role


# ==========================================
# FIND PARTICIPANT FILE OWNER
# ==========================================

async def find_participant_file(
    db,
    file_type,
    relative_path
):

    query = select(models.Participant)

    if file_type == "photos":

        query = query.where(
            models.Participant.photo_path
            == relative_path
        )

    elif file_type == "passports":

        query = query.join(
            models.PassportDetails,
            models.PassportDetails.participant_id
            == models.Participant.id
        ).where(
            models.PassportDetails.file_path
            == relative_path
        )

    elif file_type == "visas":

        query = query.join(
            models.VisaDetails,
            models.VisaDetails.participant_id
            == models.Participant.id
        ).where(
            models.VisaDetails.file_path
            == relative_path
        )

    else:
        return None

    result = await db.execute(query)

    return result.scalars().first()


# ==========================================
# FIND ACCOMPANYING FILE OWNER
# ==========================================

async def find_accompanying_file(
    db,
    file_type,
    relative_path
):

    query = select(models.Accompanying)

    if file_type == "photos":

        query = query.where(
            models.Accompanying.photo_path
            == relative_path
        )

    elif file_type == "passports":

        query = query.join(
            models.AccompanyingPassportDetails,
            models.AccompanyingPassportDetails.accompanying_id
            == models.Accompanying.id
        ).where(
            models.AccompanyingPassportDetails.file_path
            == relative_path
        )

    elif file_type == "visas":

        query = query.join(
            models.AccompanyingVisaDetails,
            models.AccompanyingVisaDetails.accompanying_id
            == models.Accompanying.id
        ).where(
            models.AccompanyingVisaDetails.file_path
            == relative_path
        )

    else:
        return None

    result = await db.execute(query)

    return result.scalars().first()


# ==========================================
# CHECK PARTICIPANT ASSIGNMENT
# ==========================================

async def has_participant_assignment(
    db,
    volunteer_id,
    participant_id
):

    result = await db.execute(

        select(
            models.VisaParticipantAssignment.id
        ).where(

            models.VisaParticipantAssignment.volunteer_id
            == volunteer_id,

            models.VisaParticipantAssignment.participant_id
            == participant_id

        ).limit(1)
    )

    return result.scalar_one_or_none() is not None


# ==========================================
# CHECK ACCOMPANYING ASSIGNMENT
# ==========================================

async def has_accompanying_assignment(
    db,
    volunteer_id,
    accompanying_id
):

    result = await db.execute(

        select(
            models.VisaAccompanyingAssignment.id
        ).where(

            models.VisaAccompanyingAssignment.volunteer_id
            == volunteer_id,

            models.VisaAccompanyingAssignment.accompanying_id
            == accompanying_id

        ).limit(1)
    )

    return result.scalar_one_or_none() is not None


# ==========================================
# PARTICIPANT FILE PERMISSION
# ==========================================


async def can_access_participant_file(

    db,

    user,

    participant,

    file_type
):

    # ======================================
    # PARTICIPANT ACCESSING OWN FILE
    # ======================================

    if participant.user_id == user.id:

        return True

    # ======================================
    # MASTER OR ADMIN
    # ======================================

    if is_admin(user):

        return True

    # ======================================
    # VISA TEAM
    # ======================================

    visa_role = get_visa_role(user)

    if visa_role == "Team Lead":

        return True

    if visa_role == "Team Member":

        return await has_participant_assignment(

            db,

            user.volunteer.id,

            participant.id
        )

    # ======================================
    # VIEWER ACCESS
    # PHOTOGRAPHS ONLY
    # ======================================

    if file_type == "photos":

        viewer = user.participant

        if (
            viewer
            and viewer.approval_status == "Approved"
            and participant.approval_status == "Approved"
        ):

            # Preserve the existing Pranth viewer
            # filtering behavior.

            if viewer.pranth_viewer:

                return (

                    viewer.pranth_id is not None

                    and viewer.pranth_id
                    == participant.pranth_id
                )

            # Arab Viewer access

            if viewer.arab_viewer:

                return True

    return False


# ==========================================
# ACCOMPANYING FILE PERMISSION
# ==========================================

async def can_access_accompanying_file(
    db,
    user,
    accompanying
):

    participant = await db.get(

        models.Participant,

        accompanying.participant_id
    )

    # Parent participant accessing
    # accompanying person's file

    if participant and participant.user_id == user.id:

        return True

    # Master or Admin

    if is_admin(user):

        return True

    # Visa Team

    visa_role = get_visa_role(user)

    if visa_role == "Team Lead":

        return True

    if visa_role == "Team Member":

        return await has_accompanying_assignment(

            db,

            user.volunteer.id,

            accompanying.id
        )

    return False


# ==========================================
# VOLUNTEER FILE PERMISSION
# ==========================================

async def can_access_volunteer_file(
    db,
    user,
    file_type,
    relative_path
):

    # The volunteer model currently only
    # stores a profile photograph.

    if file_type != "photos":

        return False

    result = await db.execute(

        select(models.Volunteer).where(

            models.Volunteer.photo_path
            == relative_path
        )
    )

    volunteers = result.scalars().all()

    if not volunteers:

        return False

    # Own photograph

    if any(v.user_id == user.id for v in volunteers):

        return True

    # Master or Admin

    if is_admin(user):

        return True

    # Visa team photographs

    if get_visa_role(user):

        return any(

            v.team_id == user.volunteer.team_id

            for v in volunteers
        )

    return False

# ==========================================
# VISA ISSUE DOCUMENT ACCESS
# ==========================================

async def can_access_issue_document(
    db,
    user,
    file_type,
    relative_path
):

    if file_type not in {"photos", "passports"}:
        return False

    document_type = (
        "photo"
        if file_type == "photos"
        else "passport"
    )

    result = await db.execute(
        select(
            models.VisaIssue,
            models.Participant.user_id
        )
        .join(
            models.VisaIssueDocument,
            models.VisaIssueDocument.issue_id
            == models.VisaIssue.id
        )
        .join(
            models.Participant,
            models.Participant.id
            == models.VisaIssue.participant_id
        )
        .where(
            models.VisaIssueDocument.file_path
            == relative_path,

            models.VisaIssueDocument.document_type
            == document_type
        )
    )

    document = result.first()

    if not document:
        return False

    issue, participant_user_id = document

    # Participant accessing their own or
    # accompanying person's issue documents

    if participant_user_id == user.id:
        return True

    # Existing admin permissions

    if is_admin(user):
        return True

    # Visa Team permissions

    visa_role = get_visa_role(user)

    if visa_role == "Team Lead":
        return True

    if visa_role == "Team Member":

        if issue.accompanying_id is not None:

            return await has_accompanying_assignment(
                db,
                user.volunteer.id,
                issue.accompanying_id
            )

        return await has_participant_assignment(
            db,
            user.volunteer.id,
            issue.participant_id
        )

    return False
# ==========================================
# AUTHORIZE PRIVATE FILE REQUEST
# ==========================================

async def authorize_private_file(
    relative_path: str,
    user,
    db: AsyncSession,
):

    parts = relative_path.split("/")

    # Required structure:
    # private_uploads/user_type/file_type/filename

    if len(parts) != 4:

        raise HTTPException(
            404,
            "File not found"
        )

    root, user_type, file_type, filename = parts

    if root != "private_uploads":

        raise HTTPException(
            404,
            "File not found"
        )

    if user_type not in ALLOWED_USER_TYPES:

        raise HTTPException(
            404,
            "File not found"
        )

    if file_type not in ALLOWED_FILE_TYPES:

        raise HTTPException(
            404,
            "File not found"
        )

    if (
        not filename
        or filename in {".", ".."}
        or "\\" in filename
        or "/" in filename
    ):

        raise HTTPException(
            400,
            "Invalid file name"
        )

    # ======================================
    # RESOLVE SAFE FILESYSTEM PATH
    # ======================================

    try:

        file_path = resolve_upload_path(
            relative_path
        )

    except (ValueError, OSError, RuntimeError):

        raise HTTPException(
            404,
            "File not found"
        )

    if not file_path.is_file():

        raise HTTPException(
            404,
            "File not found"
        )

    allowed = False

    # ======================================
    # PARTICIPANT FILE
    # ======================================

    if user_type == "participant":

        participant = await find_participant_file(

            db,

            file_type,

            relative_path
        )

        if participant:

            allowed = await can_access_participant_file(

                db,

                user,

                participant,
                
                file_type 
            )

    # ======================================
    # ACCOMPANYING FILE
    # ======================================

    elif user_type == "accompanying":

        accompanying = await find_accompanying_file(

            db,

            file_type,

            relative_path
        )

        if accompanying:

            allowed = await can_access_accompanying_file(

                db,

                user,

                accompanying
            )
        elif user_type == "visa_issues":

            allowed = await can_access_issue_document(
            db,
            user,
            file_type,
            relative_path
        )
    # ======================================
    # VOLUNTEER FILE
    # ======================================

    elif user_type == "volunteer":

        allowed = await can_access_volunteer_file(

            db,

            user,

            file_type,

            relative_path
        )
    elif user_type == "visa_issues":

        allowed = await can_access_issue_document(
            db,
            user,
            file_type,
            relative_path
        )
    if not allowed:

        raise HTTPException(
            404,
            "File not found"
        )

    return file_path


# ==========================================
# AUTHENTICATED PRIVATE FILE ENDPOINT
# ==========================================

@router.get(
    "/private_uploads/{file_path:path}"
)
async def serve_private_file(

    file_path: str,

    download: bool = False,

    current_user: models.User = Depends(
        get_current_user
    ),

    db: AsyncSession = Depends(get_db)
):

    relative_path = (
        f"private_uploads/{file_path}"
    )

    authorized_file = await authorize_private_file(

        relative_path,

        current_user,

        db,

    )

    return FileResponse(

        path=authorized_file,

        filename=authorized_file.name,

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
