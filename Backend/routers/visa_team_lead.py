from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from collections import defaultdict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from pathlib import Path
import models
from sqlalchemy import select, func, or_
from database import get_db
from utils.dependencies import get_current_user
from routers.participant import  validate_file
from utils.file_handler import save_file
from typing import Optional

router = APIRouter(prefix="/team-lead", tags=["Team Lead"])

TEAM_MEMBER_ROLE_ID = 3   # 🔥 replace with actual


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

    # =========================
    # RESPONSE
    # =========================
    return {
        "badge_id": v.badge_id,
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
        .options(selectinload(models.Volunteer.user))
        .where(
            models.Volunteer.team_id == team_id,
            models.Volunteer.role_id == TEAM_MEMBER_ROLE_ID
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
                "badge": p.badge_id,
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

@router.post("/assign")
async def assign(
    type: str = Form(...),   # "participant" OR "accompanying"
    id: int = Form(...),
    volunteer_id: int = Form(...),
    db: AsyncSession = Depends(get_db)
):
    try:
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
        .options(selectinload(models.Volunteer.user))
        .where(
            models.Volunteer.team_id == team_id,
            models.Role.role_name == "Team Member"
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
            "badge": p.badge_id,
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
        response.append({
            "member_id": m.id,
            "full_name": m.user.full_name,
            "badge_id": m.badge_id,
            "photo": m.photo_path,
            "assigned_count": len(grouped.get(m.id, [])),  # 🔥 useful
            "applications": grouped.get(m.id, [])
        })

    return response

@router.post("/upload-visa")
async def upload_visa(
    type: str = Form(...),   # "participant" OR "accompanying"
    id: int = Form(...),
    visaFile: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # VALIDATE FILE
        # =========================
        await validate_file(visaFile)

        # =========================
        # SAVE FILE
        # =========================
        if type == "participant":
            file_path = await save_file(visaFile, "participant", "visas")
        elif type == "accompanying":
            file_path = await save_file(visaFile, "accompanying", "visas")
        else:
            raise HTTPException(400, "Invalid type (participant/accompanying)")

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

            if visa:
                visa.file_path = file_path
                visa.visa_status = "Approved"
            else:
                visa = models.VisaDetails(
                    participant_id=id,
                    file_path=file_path,
                    visa_status="Approved"
                )
                db.add(visa)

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

            if visa:
                visa.file_path = file_path
                visa.visa_status = "Approved"
            else:
                visa = models.AccompanyingVisaDetails(
                    accompanying_id=id,
                    file_path=file_path,
                    visa_status="Approved"
                )
                db.add(visa)

        else:
            raise HTTPException(400, "Invalid type (participant/accompanying)")

        # =========================
        # COMMIT
        # =========================
        await db.commit()

        return {"message": "Visa uploaded successfully"}

    except HTTPException as e:
        await db.rollback()
        raise e

    except Exception as e:
        await db.rollback()
        raise HTTPException(500, str(e))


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
    
@router.get("/download-passport/{filename}")
async def download_passport(filename: str):
    file_path = Path("uploads/passports") / filename

    if not file_path.exists():
        raise HTTPException(404, "File not found")

    return FileResponse(file_path)

@router.get("/download-photo/{filename}")
async def download_photo(filename: str):
    file_path = Path("uploads/photos") / filename

    if not file_path.exists():
        raise HTTPException(404, "File not found")

    return FileResponse(file_path)

@router.get("/download-visa/{filename}")
async def download_visa(filename: str):
    file_path = Path("uploads/visas") / filename

    if not file_path.exists():
        raise HTTPException(404, "File not found")

    return FileResponse(file_path)


from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from pathlib import Path


BASE_DIR = Path("uploads").resolve()


def validate_path(path: str) -> Path:
    """Ensure file is inside uploads directory"""
    file_path = Path(path).resolve()

    # 🔒 Prevent path traversal
    if not str(file_path).startswith(str(BASE_DIR)):
        raise HTTPException(status_code=403, detail="Access denied")

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return file_path


# 🔍 PREVIEW (OPEN IN BROWSER)
@router.get("/file/preview")
async def preview_file(path: str = Query(...)):
    file_path = validate_path(path)

    return FileResponse(
        file_path,
        content_disposition_type="inline"
    )


# ⬇️ DOWNLOAD (FORCE DOWNLOAD)
@router.get("/file/download")
async def download_file(path: str = Query(...)):
    file_path = validate_path(path)

    return FileResponse(
        file_path,
        content_disposition_type="attachment",
        filename=file_path.name
    )