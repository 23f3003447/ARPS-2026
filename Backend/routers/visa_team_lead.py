import models

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi import BackgroundTasks
from fastapi.responses import FileResponse
from collections import defaultdict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import select, func, or_
from pathlib import Path
from database import get_db
from utils.dependencies import get_current_user
from routers.participant import  validate_file
from utils.file_handler import save_file
from typing import Optional
from utils.visa_files import require_visa_team_lead,visa_file_response,save_visa_document,require_active_visa_application

router = APIRouter(prefix="/team-lead", tags=["Team Lead"], dependencies=[Depends(require_visa_team_lead)])

@router.get("/profile")
async def team_lead_profile(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.volunteer:
        raise HTTPException(status_code=403, detail="Access denied")

    v = user_data.volunteer
    team_id = v.team_id

    # =========================
    # TEAM MEMBER ROLE ID
    # =========================
    role_result = await db.execute(
        select(models.Role.id).where(models.Role.role_name == "Team Member")
    )
    team_member_role_id = role_result.scalar()

    # =========================
    # TOTAL VOLUNTEERS
    # =========================
    total_volunteers = await db.scalar(
        select(func.count(models.Volunteer.id)).where(
            models.Volunteer.team_id == team_id,
            models.Volunteer.role_id == team_member_role_id
        )
    ) or 0

    # =========================
    # TOTAL APPLICATIONS
    # =========================
    participant_apps = await db.scalar(
        select(func.count(models.VisaParticipantAssignment.id))
        .join(models.Volunteer)
        .where(models.Volunteer.team_id == team_id)
    ) or 0

    accompanying_apps = await db.scalar(
        select(func.count(models.VisaAccompanyingAssignment.id))
        .join(models.Volunteer)
        .where(models.Volunteer.team_id == team_id)
    ) or 0

    total_applications = participant_apps + accompanying_apps

    # =========================
    # COMPLETED VISAS (APPROVED)
    # =========================
    completed_participants = await db.scalar(
        select(func.count(models.VisaParticipantAssignment.id))
        .join(models.Volunteer)
        .join(
            models.VisaDetails,
            models.VisaDetails.participant_id ==
            models.VisaParticipantAssignment.participant_id
        )
        .where(
            models.Volunteer.team_id == team_id,
            models.VisaDetails.visa_status == "Approved"
        )
    ) or 0

    completed_accompanying = await db.scalar(
        select(func.count(models.VisaAccompanyingAssignment.id))
        .join(models.Volunteer)
        .join(
            models.AccompanyingVisaDetails,
            models.AccompanyingVisaDetails.accompanying_id ==
            models.VisaAccompanyingAssignment.accompanying_id
        )
        .where(
            models.Volunteer.team_id == team_id,
            models.AccompanyingVisaDetails.visa_status == "Approved"
        )
    ) or 0

    completed_visas = completed_participants + completed_accompanying

    # =========================
    # PENDING VISAS
    # =========================
    pending_participants = await db.scalar(
        select(func.count(models.VisaParticipantAssignment.id))
        .join(models.Volunteer)
        .outerjoin(
            models.VisaDetails,
            models.VisaDetails.participant_id ==
            models.VisaParticipantAssignment.participant_id
        )
        .where(
            models.Volunteer.team_id == team_id,
            or_(
                models.VisaDetails.id == None,
                models.VisaDetails.visa_status != "Approved"
            )
        )
    ) or 0

    pending_accompanying = await db.scalar(
        select(func.count(models.VisaAccompanyingAssignment.id))
        .join(models.Volunteer)
        .outerjoin(
            models.AccompanyingVisaDetails,
            models.AccompanyingVisaDetails.accompanying_id ==
            models.VisaAccompanyingAssignment.accompanying_id
        )
        .where(
            models.Volunteer.team_id == team_id,
            or_(
                models.AccompanyingVisaDetails.id == None,
                models.AccompanyingVisaDetails.visa_status != "Approved"
            )
        )
    ) or 0

    pending_visas = pending_participants + pending_accompanying
    return {
        "badge_id": user_data.badge_id,
        "photo": v.photo_path,
        "total_volunteers": total_volunteers,
        "total_applications": total_applications,
        "pending_visas": pending_visas,
        "completed_visas": completed_visas
    }

@router.get("/team-members")
async def get_team_members(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    team_id = user_data.volunteer.team_id

    # =========================
    # TEAM MEMBERS ONLY
    # =========================
    result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .options(selectinload(models.Volunteer.user))
        .where(
            models.Volunteer.team_id == team_id,
            models.Role.role_name == "Team Member"
        )
    )

    members = result.scalars().all()

    # =========================
    # PARTICIPANT ASSIGNMENTS
    # =========================
    p_counts = await db.execute(
        select(
            models.VisaParticipantAssignment.volunteer_id,
            func.count(models.VisaParticipantAssignment.id)
        ).group_by(models.VisaParticipantAssignment.volunteer_id)
    )

    p_map = dict(p_counts.all())

    # =========================
    # ACCOMPANYING ASSIGNMENTS
    # =========================
    a_counts = await db.execute(
        select(
            models.VisaAccompanyingAssignment.volunteer_id,
            func.count(models.VisaAccompanyingAssignment.id)
        ).group_by(models.VisaAccompanyingAssignment.volunteer_id)
    )

    a_map = dict(a_counts.all())

    # =========================
    # FINAL RESPONSE
    # =========================
    return [
        {
            "id": m.id,
            "full_name": m.user.full_name,
            "assigned_count": p_map.get(m.id, 0) + a_map.get(m.id, 0)
        }
        for m in members
    ]

@router.get("/visa-participants")
async def visa_participants(
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # GET ASSIGNED PARTICIPANTS
    # =========================
    p_assigned_result = await db.execute(
        select(models.VisaParticipantAssignment.participant_id)
    )
    assigned_participants = set(p_assigned_result.scalars().all())

    # =========================
    # GET ASSIGNED ACCOMPANYING
    # =========================
    a_assigned_result = await db.execute(
        select(models.VisaAccompanyingAssignment.accompanying_id)
    )
    assigned_accompanying = set(a_assigned_result.scalars().all())

    # =========================
    # FETCH PARTICIPANTS
    # =========================
    result = await db.execute(
        select(models.Participant)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.passport),

            selectinload(models.Participant.accompanying)
            .selectinload(models.Accompanying.passport)
        )
        .where(models.Participant.visa_required == True)
    )

    participants = result.scalars().all()

    response = []

    for p in participants:

        # =========================
        # PARTICIPANT
        # =========================
        if p.id not in assigned_participants:
            response.append({
                "type": "participant",
                "id": p.id,
                "name": p.user.full_name,
                "badge": p.user.badge_id,
                "photo": p.photo_path,
            })

        # =========================
        # ACCOMPANYING (SEPARATE CHECK)
        # =========================
        for a in p.accompanying:
            if a.id not in assigned_accompanying:
                response.append({
                    "type": "accompanying",
                    "id": a.id,
                    "name": a.full_name,
                    "badge": a.badge_id,
                    "photo": a.photo_path,
                })

    return response

# ==========================================
# VISA REQUIREMENT MANAGEMENT
# ==========================================

@router.get("/visa-requirements")
async def get_visa_requirements(
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(
            models.Participant.id.label("participant_id"),
            models.User.full_name.label("name"),
            models.User.badge_id.label("badge_id"),
            models.Participant.visa_required
        )
        .join(
            models.User,
            models.User.id == models.Participant.user_id
        )
        .where(
            models.Participant.approval_status == "Approved"
        )
        .order_by(models.User.full_name.asc())
    )

    return [
        dict(row)
        for row in result.mappings().all()
    ]

@router.post("/assign")
async def assign(
    type: str = Form(...),
    id: int = Form(...),
    volunteer_id: int = Form(...),
    db: AsyncSession = Depends(get_db),
    user_data: models.User = Depends(require_visa_team_lead)
):  
    try:

        team_id = user_data.volunteer.team_id

        # Lock the team during allocation.

        team = (
            await db.execute(
                select(models.Team)
                .where(models.Team.id == team_id)
                .with_for_update()
            )
        ).scalars().first()

        if not team:

            raise HTTPException(404, "Team not found")

        # Recheck the current user's role after acquiring the lock.

        current_lead = (
            await db.execute(
                select(models.Volunteer.id)
                .join(
                    models.Role,
                    models.Role.id == models.Volunteer.role_id
                )
                .join(
                    models.User,
                    models.User.id == models.Volunteer.user_id
                )
                .where(
                    models.Volunteer.id == user_data.volunteer.id,
                    models.Volunteer.team_id == team_id,
                    models.Role.role_name == "Team Lead",
                    models.Volunteer.approval_status == "Approved",
                    models.User.is_blacklisted.is_not(True)
                )
            )
        ).scalar_one_or_none()

        if current_lead is None:

            raise HTTPException(
                403,
                "You are no longer the Visa Team Lead"
            )

        await require_active_visa_application(
            db, type, id
        )

        # Validate the selected volunteer.

        v_result = await db.execute(
            select(models.Volunteer)
            .join(
                models.Role,
                models.Role.id == models.Volunteer.role_id
            )
            .join(
                models.User,
                models.User.id == models.Volunteer.user_id
            )
            .where(
                models.Volunteer.id == volunteer_id,
                models.Volunteer.team_id == team_id,
                models.Volunteer.approval_status == "Approved",
                models.Role.role_name.in_([
                    "Team Member",
                    "Team Lead"
                ]),
                models.User.is_blacklisted.is_not(True)
            )
        )

        volunteer = v_result.scalars().first()

        if not volunteer:

            raise HTTPException(
                400,
                "Invalid or inactive team volunteer"
            )

        # Continue with your existing
        # PARTICIPANT ASSIGNMENT section.
        # =========================
        # VALIDATE VOLUNTEER
        # =========================
        v_result = await db.execute(
            select(models.Volunteer).where(models.Volunteer.id == volunteer_id)
        )
        volunteer = v_result.scalars().first()

        if not volunteer:
            raise HTTPException(400, "Invalid volunteer_id")

        # =========================
        # PARTICIPANT ASSIGNMENT
        # =========================
        if type == "participant":

            p_result = await db.execute(
                select(models.Participant).where(models.Participant.id == id)
            )
            participant = p_result.scalars().first()

            if not participant:
                raise HTTPException(400, "Invalid participant_id")

            # check duplicate
            existing = await db.execute(
                select(models.VisaParticipantAssignment).where(
                    models.VisaParticipantAssignment.participant_id == id
                )
            )

            if existing.scalars().first():
                raise HTTPException(400, "Participant already assigned")

            assignment = models.VisaParticipantAssignment(
                participant_id=id,
                volunteer_id=volunteer_id
            )

        # =========================
        # ACCOMPANYING ASSIGNMENT
        # =========================
        elif type == "accompanying":

            a_result = await db.execute(
                select(models.Accompanying).where(models.Accompanying.id == id)
            )
            accompanying = a_result.scalars().first()

            if not accompanying:
                raise HTTPException(400, "Invalid accompanying_id")

            # check duplicate
            existing = await db.execute(
                select(models.VisaAccompanyingAssignment).where(
                    models.VisaAccompanyingAssignment.accompanying_id == id
                )
            )

            if existing.scalars().first():
                raise HTTPException(400, "Accompanying already assigned")

            assignment = models.VisaAccompanyingAssignment(
                accompanying_id=id,
                volunteer_id=volunteer_id
            )

        else:
            raise HTTPException(400, "Invalid type (participant/accompanying)")

        # =========================
        # SAVE
        # =========================
        db.add(assignment)
        await db.commit()

        return {"message": "Assigned successfully"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(500, str(e))

@router.get("/team-overview")
async def team_overview(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.volunteer:
        raise HTTPException(status_code=403, detail="Access denied")

    team_id = user_data.volunteer.team_id

    # =========================
    # GET TEAM MEMBERS (ONLY TEAM MEMBERS)
    # =========================
    members_result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .options(selectinload(models.Volunteer.user),
        selectinload(models.Volunteer.role))
        .where(
            models.Volunteer.team_id == team_id,
            models.Role.role_name.in_(["Team Member","Team Lead"])
        )
    )

    members = members_result.scalars().all()

    # =========================
    # PARTICIPANT ASSIGNMENTS
    # =========================
    p_assignments_result = await db.execute(
        select(models.VisaParticipantAssignment)
        .join(models.Volunteer)
        .options(
            selectinload(models.VisaParticipantAssignment.participant)
            .selectinload(models.Participant.user),

            selectinload(models.VisaParticipantAssignment.participant)
            .selectinload(models.Participant.passport),

            selectinload(models.VisaParticipantAssignment.participant)
            .selectinload(models.Participant.visa)
        )
        .where(models.Volunteer.team_id == team_id)
    )

    p_assignments = p_assignments_result.scalars().all()

    # =========================
    # ACCOMPANYING ASSIGNMENTS
    # =========================
    a_assignments_result = await db.execute(
        select(models.VisaAccompanyingAssignment)
        .join(models.Volunteer)
        .options(
            selectinload(models.VisaAccompanyingAssignment.accompanying)
            .selectinload(models.Accompanying.passport),

            selectinload(models.VisaAccompanyingAssignment.accompanying)
            .selectinload(models.Accompanying.visa)
        )
        .where(models.Volunteer.team_id == team_id)
    )

    a_assignments = a_assignments_result.scalars().all()

    # =========================
    # GROUP DATA
    # =========================
    grouped = defaultdict(list)

    # 🔹 PARTICIPANTS
    for a in p_assignments:
        p = a.participant

        grouped[a.volunteer_id].append({
            "type": "participant",
            "id": p.id,
            "name": p.user.full_name,
            "badge": p.user.badge_id,
            "photo": p.photo_path,
            "passport": p.passport.file_path if p.passport else None,
            "visa": p.visa.file_path if p.visa else None,
            "agency": p.visa.agency if p.visa else None,
            "locality": p.visa.locality if p.visa else None,
            "visa_status": p.visa.visa_status if p.visa else "Pending"
        })

    # 🔹 ACCOMPANYING
    for a in a_assignments:
        acc = a.accompanying

        grouped[a.volunteer_id].append({
            "type": "accompanying",
            "id": acc.id,
            "name": acc.full_name,
            "badge": acc.badge_id,
            "photo": acc.photo_path,
            "passport": acc.passport.file_path if acc.passport else None,
            "visa": acc.visa.file_path if acc.visa else None,
            "agency": acc.visa.agency if acc.visa else None,
            "locality": acc.visa.locality if acc.visa else None,
            "visa_status": acc.visa.visa_status if acc.visa else "Pending"
        })

    # =========================
    # FINAL RESPONSE
    # =========================
    response = []

    for m in members:
        if (m.role.role_name == "Team Lead" and not grouped.get(m.id)):
            continue  # skip team leads with no assignments
        response.append({
            "member_id": m.id,
            "full_name": m.user.full_name,
            "badge_id": m.user.badge_id,
            "photo": m.photo_path,
            "assigned_count": len(grouped.get(m.id, [])),  # 🔥 useful
            "applications": grouped.get(m.id, []),
            "role": m.role.role_name,
        })

    return response


@router.post("/upload-visa")
async def upload_visa(
    background_tasks: BackgroundTasks,
    type: str = Form(...),
    id: int = Form(...),
    visaFile: UploadFile = File(...),
    user_data: models.User = Depends(require_visa_team_lead),
    db: AsyncSession = Depends(get_db)
):
    return await save_visa_document(
        db=db,
        user=user_data,
        application_type=type,
        application_id=id,
        visa_file=visaFile,
        background_tasks=background_tasks
    )
@router.post("/update-visa-meta")
async def update_visa_meta(
    type: str = Form(...),  # "participant" OR "accompanying"
    id: int = Form(...),
    agency: Optional[str] = Form(None),
    locality: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # VALIDATION
        # =========================
        if agency is None and locality is None:
            raise HTTPException(400, "Provide at least agency or locality")

        # =========================
        # PARTICIPANT FLOW
        # =========================
        if type == "participant":

            p_result = await db.execute(
                select(models.Participant).where(models.Participant.id == id)
            )
            participant = p_result.scalars().first()

            if not participant:
                raise HTTPException(400, "Invalid participant_id")

            result = await db.execute(
                select(models.VisaDetails).where(
                    models.VisaDetails.participant_id == id
                )
            )
            visa = result.scalars().first()

            if not visa:
                visa = models.VisaDetails(participant_id=id)
                db.add(visa)

            if agency is not None:
                visa.agency = agency

            if locality is not None:
                visa.locality = locality

        # =========================
        # ACCOMPANYING FLOW
        # =========================
        elif type == "accompanying":

            a_result = await db.execute(
                select(models.Accompanying).where(models.Accompanying.id == id)
            )
            acc = a_result.scalars().first()

            if not acc:
                raise HTTPException(400, "Invalid accompanying_id")

            result = await db.execute(
                select(models.AccompanyingVisaDetails).where(
                    models.AccompanyingVisaDetails.accompanying_id == id
                )
            )
            visa = result.scalars().first()

            if not visa:
                visa = models.AccompanyingVisaDetails(accompanying_id=id)
                db.add(visa)

            if agency is not None:
                visa.agency = agency

            if locality is not None:
                visa.locality = locality

        else:
            raise HTTPException(400, "Invalid type (participant/accompanying)")

        # =========================
        # COMMIT
        # =========================
        await db.commit()

        return {"message": "Visa details updated"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(500, str(e))


@router.get("/file/preview")
async def preview_file(

    path: str = Query(...),

    user_data: models.User = Depends(
        require_visa_team_lead
    ),

    db: AsyncSession = Depends(get_db)
):

    return await visa_file_response(

        path=path,

        user=user_data,

        db=db,

        download=False
    )



@router.get("/file/download")
async def download_file(

    path: str = Query(...),

    user_data: models.User = Depends(
        require_visa_team_lead
    ),

    db: AsyncSession = Depends(get_db)
):

    return await visa_file_response(

        path=path,

        user=user_data,

        db=db,

        download=True
    )
