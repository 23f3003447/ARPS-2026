from typing import Literal, Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    BackgroundTasks,
    UploadFile,
    File
)

from sqlalchemy import select, and_, or_, literal
from sqlalchemy.ext.asyncio import AsyncSession

import models

from database import get_db
from schemas import VisaIssueCreate

from utils.dependencies import get_current_user
from utils.file_handler import save_file
from utils.visa_files import cleanup_uploaded_file

from routers.private_files import (
    get_visa_role,
    has_participant_assignment,
    has_accompanying_assignment
)

from email_utils import send_visa_issue_email


router = APIRouter(
    prefix="/visa-issues",
    tags=["Visa Issues"]
)


# ==========================================
# VISA TEAM AUTHORIZATION
# ==========================================

def require_visa_staff(user):

    role = get_visa_role(user)

    if role not in {"Team Lead", "Team Member"}:
        raise HTTPException(
            403,
            "Visa Team access required"
        )

    return role


# ==========================================
# CHECK APPLICATION ACCESS
# ==========================================

async def can_manage_application(
    db,
    user,
    application_type,
    application_id
):

    role = require_visa_staff(user)

    if role == "Team Lead":
        return True

    if application_type == "participant":

        return await has_participant_assignment(
            db,
            user.volunteer.id,
            application_id
        )

    return await has_accompanying_assignment(
        db,
        user.volunteer.id,
        application_id
    )


# ==========================================
# RAISE VISA ISSUE
# ==========================================

@router.post("/raise", status_code=201)
async def raise_visa_issue(
    payload: VisaIssueCreate,
    background_tasks: BackgroundTasks,
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):

    require_visa_staff(user_data)

    subject = payload.subject.strip()
    message = payload.message.strip()

    if (
        len(subject) < 3
        or len(message) < 5
        or "\r" in subject
        or "\n" in subject
    ):
        raise HTTPException(
            400,
            "Invalid issue subject or description"
        )

    # Determine the parent participant
    if payload.application_type == "participant":

        participant_id = payload.application_id
        accompanying_id = None

    else:

        accompanying = await db.get(
            models.Accompanying,
            payload.application_id
        )

        if not accompanying:
            raise HTTPException(
                404,
                "Accompanying person not found"
            )

        participant_id = accompanying.participant_id
        accompanying_id = accompanying.id

    # Lock parent to coordinate with visa requirement changes
    participant = await db.scalar(
        select(models.Participant)
        .where(models.Participant.id == participant_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if not participant:
        raise HTTPException(404, "Participant not found")

    allowed = await can_manage_application(
        db,
        user_data,
        payload.application_type,
        payload.application_id
    )

    if not allowed:
        raise HTTPException(
            403,
            "Application is not assigned to you"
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
            "Participant account not found"
        )

    applicant_name = (
        recipient.full_name
        if accompanying_id is None
        else accompanying.full_name
    ) or "Applicant"

    # Store issue
    issue = models.VisaIssue(
        participant_id=participant.id,
        accompanying_id=accompanying_id,
        applicant_name=applicant_name,
        subject=subject,
        message=message,
        status="Open",
        raised_by_user_id=user_data.id,
        raised_by_name=user_data.full_name
    )

    db.add(issue)

    await db.flush()

    # Prepare notification before commit
    issue_id = issue.id
    encrypted_email = recipient.email
    participant_name = recipient.full_name or "Participant"

    await db.commit()

    # Send only after successful commit
    background_tasks.add_task(
        send_visa_issue_email,
        encrypted_email=encrypted_email,
        participant_name=participant_name,
        applicant_name=applicant_name,
        issue_id=issue_id,
        subject=subject,
        message=message
    )

    return {
        "message": "Issue raised successfully",
        "issue_id": issue_id
    }


# ==========================================
# GET VISA ISSUE HISTORY
# ==========================================

@router.get("/list")
async def get_visa_issues(
    scope: Literal["team", "participant"],
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):

    issue_model = models.VisaIssue

    # ==========================================
    # PARTICIPANT AUTHORIZATION
    # ==========================================

    if scope == "participant":

        if not user_data.participant:
            raise HTTPException(
                403,
                "Access denied"
            )

        access_filter = (
            issue_model.participant_id
            == user_data.participant.id
        )

        manageable = literal(False)

    # ==========================================
    # VISA TEAM AUTHORIZATION
    # ==========================================

    else:

        role = require_visa_staff(user_data)

        # Team Lead can access all visa issues

        if role == "Team Lead":

            access_filter = literal(True)

            manageable = literal(True)

        # Team Member access

        else:

            my_id = user_data.volunteer.id

            # Participant assignment check

            participant_assigned = select(
                models.VisaParticipantAssignment.id
            ).where(

                models.VisaParticipantAssignment.volunteer_id
                == my_id,

                models.VisaParticipantAssignment.participant_id
                == issue_model.participant_id

            ).exists()

            # Accompanying assignment check

            accompanying_assigned = select(
                models.VisaAccompanyingAssignment.id
            ).where(

                models.VisaAccompanyingAssignment.volunteer_id
                == my_id,

                models.VisaAccompanyingAssignment.accompanying_id
                == issue_model.accompanying_id

            ).exists()

            manageable = or_(
                and_(
                    issue_model.accompanying_id.is_(None),

                    participant_assigned
                ),

                and_(
                    issue_model.accompanying_id.is_not(None),

                    accompanying_assigned
                )
            )

            # Preserve issue history after reassignment

            access_filter = or_(

                manageable,

                issue_model.raised_by_user_id
                == user_data.id
            )

    # ==========================================
    # FETCH ALL AUTHORIZED ISSUES
    # ==========================================

    result = await db.execute(
        select(

            issue_model,

            models.Participant.visa_required,

            manageable.label("manageable")

        )
        .join(

            models.Participant,

            models.Participant.id
            == issue_model.participant_id

        )
        .where(access_filter)
        .order_by(
            issue_model.created_at.desc()
        )
    )

    issue_rows = result.all()

    # ==========================================
    # IDENTIFY ISSUES WITH DOCUMENT ACCESS
    # ==========================================

    document_access_ids = [

        issue.id

        for issue, visa_required, can_manage in issue_rows

        if (
            scope == "participant"
            or bool(can_manage)
        )
    ]

    # ==========================================
    # FETCH SEPARATE ISSUE DOCUMENTS
    # ==========================================

    documents_by_issue = {}

    if document_access_ids:

        documents_result = await db.execute(
            select(models.VisaIssueDocument)
            .where(

                models.VisaIssueDocument.issue_id.in_(
                    document_access_ids
                )

            )
            .order_by(

                models.VisaIssueDocument.uploaded_at.desc(),

                models.VisaIssueDocument.id.desc()

            )
        )

        documents = documents_result.scalars().all()

        for document in documents:

            documents_by_issue.setdefault(
                document.issue_id,
                []
            ).append({

                "id": document.id,

                "document_type":
                    document.document_type,

                "file_path":
                    document.file_path,

                "uploaded_at":
                    document.uploaded_at
            })

    # ==========================================
    # PREPARE RESPONSE
    # ==========================================

    response = []

    for issue, visa_required, can_manage in issue_rows:

        is_accompanying = (
            issue.accompanying_id is not None
        )

        response.append({

            # Issue Details

            "id": issue.id,

            "application_type": (
                "accompanying"
                if is_accompanying
                else "participant"
            ),

            "application_id": (
                issue.accompanying_id
                if is_accompanying
                else issue.participant_id
            ),

            "applicant_name":
                issue.applicant_name,

            "subject":
                issue.subject,

            "message":
                issue.message,

            "status":
                issue.status,

            # Raised and resolved details

            "raised_by":
                issue.raised_by_name,

            "resolved_by":
                issue.resolved_by_name,

            "created_at":
                issue.created_at,

            "updated_at":
                issue.updated_at,

            "resolved_at":
                issue.resolved_at,

            # Document reupload timestamps

            "photo_reuploaded_at":
                issue.photo_reuploaded_at,

            "passport_reuploaded_at":
                issue.passport_reuploaded_at,

            # Separate document submission history

            "documents":
                documents_by_issue.get(
                    issue.id,
                    []
                ),

            # Resolve permission

            "can_resolve": (
                scope == "team"
                and bool(can_manage)
                and issue.status != "Resolved"
            ),

            # Reupload permission

            "can_upload": (
                scope == "participant"
                and visa_required is True
                and issue.status != "Resolved"
            )
        })

    return response

# ==========================================
# MARK ISSUE AS RESOLVED
# ==========================================

@router.patch("/{issue_id}/resolve")
async def resolve_visa_issue(
    issue_id: int,
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):

    require_visa_staff(user_data)

    issue = await db.scalar(
        select(models.VisaIssue)
        .where(models.VisaIssue.id == issue_id)
        .with_for_update()
    )

    if not issue:
        raise HTTPException(404, "Issue not found")

    application_type = (
        "accompanying"
        if issue.accompanying_id is not None
        else "participant"
    )

    application_id = (
        issue.accompanying_id
        if issue.accompanying_id is not None
        else issue.participant_id
    )

    allowed = await can_manage_application(
        db,
        user_data,
        application_type,
        application_id
    )

    if not allowed:
        raise HTTPException(
            403,
            "You cannot resolve this issue"
        )

    if issue.status == "Resolved":

        return {
            "message": "Issue already resolved"
        }

    issue.status = "Resolved"

    issue.resolved_at = models.oman_time()

    issue.resolved_by_user_id = user_data.id
    issue.resolved_by_name = user_data.full_name

    await db.commit()

    return {
        "message": "Issue resolved successfully"
    }


# ==========================================
# PARTICIPANT REUPLOAD DOCUMENTS
# ==========================================

@router.post("/{issue_id}/reupload")
async def reupload_documents(
    issue_id: int,

    photo: Optional[UploadFile] = File(None),

    passport: Optional[UploadFile] = File(None),

    user_data: models.User = Depends(get_current_user),

    db: AsyncSession = Depends(get_db)
):

    if not user_data.participant:
        raise HTTPException(
            403,
            "Participant access required"
        )

    if not photo and not passport:
        raise HTTPException(
            400,
            "Select at least one document"
        )

    new_paths = []

    try:

        # ======================================
        # VERIFY ISSUE OWNERSHIP
        # ======================================

        issue = await db.scalar(
            select(models.VisaIssue)
            .where(
                models.VisaIssue.id == issue_id,

                models.VisaIssue.participant_id
                == user_data.participant.id
            )
            .with_for_update()
        )

        if not issue:
            raise HTTPException(
                404,
                "Issue not found"
            )

        if issue.status == "Resolved":
            raise HTTPException(
                400,
                "This issue has already been resolved"
            )

        # ======================================
        # VERIFY PARENT PARTICIPANT
        # ======================================

        participant = await db.scalar(
            select(models.Participant)
            .where(
                models.Participant.id
                == issue.participant_id
            )
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if not participant:
            raise HTTPException(
                404,
                "Participant not found"
            )

        if participant.visa_required is not True:
            raise HTTPException(
                400,
                "Visa is no longer required"
            )

        # ======================================
        # VERIFY ACCOMPANYING PERSON
        # ======================================

        if issue.accompanying_id is not None:

            accompanying = await db.scalar(
                select(models.Accompanying)
                .where(
                    models.Accompanying.id
                    == issue.accompanying_id,

                    models.Accompanying.participant_id
                    == participant.id
                )
            )

            if not accompanying:
                raise HTTPException(
                    404,
                    "Accompanying person not found"
                )

        # ======================================
        # SAVE CORRECTED PHOTOGRAPH SEPARATELY
        # ======================================

        if photo:

            photo_path = await save_file(
                photo,
                "visa_issues",
                "photos"
            )

            new_paths.append(photo_path)

            photo_document = models.VisaIssueDocument(

                issue_id=issue.id,

                document_type="photo",

                file_path=photo_path,

                uploaded_by_user_id=user_data.id,

                uploaded_at=models.oman_time()
            )

            db.add(photo_document)

            issue.photo_reuploaded_at = models.oman_time()

        # ======================================
        # SAVE CORRECTED PASSPORT SEPARATELY
        # ======================================

        if passport:

            passport_path = await save_file(
                passport,
                "visa_issues",
                "passports"
            )

            new_paths.append(passport_path)

            passport_document = models.VisaIssueDocument(

                issue_id=issue.id,

                document_type="passport",

                file_path=passport_path,

                uploaded_by_user_id=user_data.id,

                uploaded_at=models.oman_time()
            )

            db.add(passport_document)

            issue.passport_reuploaded_at = models.oman_time()

        # ======================================
        # UPDATE ISSUE STATUS
        # ======================================

        issue.status = "Under Review"

        issue.updated_at = models.oman_time()

        await db.commit()

    except Exception:

        await db.rollback()

        # Only remove new files if upload fails.
        # Never delete existing registration documents
        # or previous issue submissions.

        for path in new_paths:
            cleanup_uploaded_file(path)

        raise

    return {
        "message": "Corrected documents submitted successfully",
        "status": "Under Review"
    }

    if not user_data.participant:
        raise HTTPException(
            403,
            "Participant access required"
        )

    if not photo and not passport:
        raise HTTPException(
            400,
            "Select at least one document"
        )

    new_paths = []
    old_paths = []

    try:

        # Verify issue belongs to this participant
        issue = await db.scalar(
            select(models.VisaIssue)
            .where(
                models.VisaIssue.id == issue_id,
                models.VisaIssue.participant_id
                == user_data.participant.id
            )
            .with_for_update()
        )

        if not issue:
            raise HTTPException(
                404,
                "Issue not found"
            )

        if issue.status == "Resolved":
            raise HTTPException(
                400,
                "This issue has already been resolved"
            )

        participant = await db.scalar(
            select(models.Participant)
            .where(
                models.Participant.id
                == issue.participant_id
            )
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if not participant:
            raise HTTPException(
                404,
                "Participant not found"
            )

        if participant.visa_required is not True:
            raise HTTPException(
                400,
                "Visa is no longer required"
            )

        # Determine whose documents to update
        if issue.accompanying_id is None:

            application = participant

            application_type = "participant"

            passport_model = models.PassportDetails

            foreign_key = "participant_id"

        else:

            application = await db.scalar(
                select(models.Accompanying)
                .where(
                    models.Accompanying.id
                    == issue.accompanying_id,

                    models.Accompanying.participant_id
                    == participant.id
                )
                .with_for_update()
                .execution_options(populate_existing=True)
            )

            application_type = "accompanying"

            passport_model = models.AccompanyingPassportDetails

            foreign_key = "accompanying_id"

        if not application:
            raise HTTPException(
                404,
                "Application not found"
            )

        # ==============================
        # REUPLOAD PHOTOGRAPH
        # ==============================

        if photo:

            old_photo_path = application.photo_path

            new_photo_path = await save_file(
                photo,
                application_type,
                "photos"
            )

            new_paths.append(new_photo_path)

            application.photo_path = new_photo_path

            if old_photo_path:
                old_paths.append(old_photo_path)

            issue.photo_reuploaded_at = models.oman_time()

        # ==============================
        # REUPLOAD PASSPORT
        # ==============================

        if passport:

            passport_details = await db.scalar(
                select(passport_model)
                .where(
                    getattr(
                        passport_model,
                        foreign_key
                    ) == application.id
                )
            )

            new_passport_path = await save_file(
                passport,
                application_type,
                "passports"
            )

            new_paths.append(new_passport_path)

            if passport_details:

                if passport_details.file_path:
                    old_paths.append(
                        passport_details.file_path
                    )

                passport_details.file_path = new_passport_path

            else:

                passport_details = passport_model(
                    **{
                        foreign_key: application.id,

                        "file_path": new_passport_path
                    }
                )

                db.add(passport_details)

            issue.passport_reuploaded_at = models.oman_time()

        # Participant cannot resolve the issue
        issue.status = "Under Review"
        issue.updated_at = models.oman_time()

        await db.commit()

    except Exception:

        await db.rollback()

        # Remove newly uploaded files on failure
        for path in new_paths:
            cleanup_uploaded_file(path)

        raise

    # Remove replaced documents only after successful commit
    for path in old_paths:
        if path not in new_paths:
            cleanup_uploaded_file(path)

    return {
        "message": "Documents uploaded successfully",
        "status": "Under Review"
    }