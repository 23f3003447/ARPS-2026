from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from collections import defaultdict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from pathlib import Path
import models

from database import get_db
from utils.dependencies import get_current_user
from utils.security import decrypt_data
from routers.participant import save_file, validate_file

router = APIRouter(prefix="/team-lead", tags=["Team Lead"])

VISA_DIR = Path("uploads/visas")
VISA_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/profile")
async def team_lead_profile(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.volunteer:
        raise HTTPException(403, "Access denied")

    v = user_data.volunteer

    return {
        "full_name": user_data.full_name,
        "email": decrypt_data(user_data.email),
        "badge_id": v.badge_id,
        "photo": v.photo_path
    }

@router.get("/team-members")
async def get_team_members(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    team_id = user_data.volunteer.team_id

    result = await db.execute(
        select(models.Volunteer)
        .options(selectinload(models.Volunteer.user),
                selectinload(models.Volunteer.vibhag),
                selectinload(models.Volunteer.bhag))
        .where(models.Volunteer.team_id == team_id)
    )

    members = result.scalars().all()

    return [
        {
            "id": m.id,
            "full_name": m.user.full_name,
            "badge_id": m.badge_id,
            "photo": m.photo_path,
            "vibhag": m.vibhag,
            "bhag": m.bhag  # adjust if needed
        }
        for m in members
    ]

@router.get("/visa-participants")
async def visa_participants(
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(models.Participant)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.passport),
            selectinload(models.Participant.accompanying)
        )
        .where(models.Participant.visa_required == True)
    )

    participants = result.scalars().all()

    response = []

    for p in participants:
        response.append({
            "type": "participant",
            "id": p.id,
            "name": p.user.full_name,
            "badge": p.badge_id,
            "photo": p.photo_path,
            "passport": p.passport.file_path if p.passport else None
        })

        # include accompanying
        for a in p.accompanying:
            response.append({
                "type": "accompanying",
                "id": a.id,
                "name": a.full_name,
                "badge": a.badge_id,
                "photo": a.photo_path,
                "passport": a.passport.file_path if a.passport else None
            })

    return response

@router.post("/assign")
async def assign_participant(
    participant_id: int = Form(...),
    volunteer_id: int = Form(...),
    db: AsyncSession = Depends(get_db)
):
    assignment = models.VisaParticipantAssignment(
        participant_id=participant_id,
        volunteer_id=volunteer_id
    )

    db.add(assignment)
    await db.commit()

    return {"message": "Assigned successfully"}

@router.get("/team-overview")
async def team_overview(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # AUTH CHECK
    # =========================
    if not user_data or not user_data.volunteer:
        raise HTTPException(status_code=403, detail="Access denied")

    team_id = user_data.volunteer.team_id

    # =========================
    # GET TEAM MEMBERS
    # =========================
    members_result = await db.execute(
        select(models.Volunteer)
        .options(selectinload(models.Volunteer.user))
        .where(models.Volunteer.team_id == team_id)
    )

    members = members_result.scalars().all()

    # =========================
    # GET ASSIGNMENTS
    # =========================
    assignments_result = await db.execute(
        select(models.ParticipantAssignment)
        .options(
            selectinload(models.ParticipantAssignment.participant)
            .selectinload(models.Participant.user),

            selectinload(models.ParticipantAssignment.participant)
            .selectinload(models.Participant.passport),

            selectinload(models.ParticipantAssignment.participant)
            .selectinload(models.Participant.visa)
        )
    )

    assignments = assignments_result.scalars().all()

    # =========================
    # GROUP BY VOLUNTEER
    # =========================
    grouped = defaultdict(list)

    for a in assignments:
        p = a.participant

        grouped[a.volunteer_id].append({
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
            "participants": grouped.get(m.id, [])  # empty if none
        })

    return response

@router.post("/upload-visa")
async def upload_visa(
    participant_id: int = Form(...),
    agency: str = Form(None),
    locality: str = Form(None),
    visaFile: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    await validate_file(visaFile)

    file_path = await save_file(visaFile, "uploads/visas")

    result = await db.execute(
        select(models.VisaDetails).where(
            models.VisaDetails.participant_id == participant_id
        )
    )

    visa = result.scalars().first()

    if visa:
        visa.file_path = file_path
        visa.agency = agency
        visa.locality = locality
        visa.visa_status = "Approved"
    else:
        visa = models.VisaDetails(
            participant_id=participant_id,
            file_path=file_path,
            agency=agency,
            locality=locality,
            visa_status="Approved"
        )
        db.add(visa)

    await db.commit()

    return {"message": "Visa uploaded"}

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
