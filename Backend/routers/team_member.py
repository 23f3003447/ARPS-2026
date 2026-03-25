from fastapi import APIRouter, Depends, Form, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from utils.dependencies import get_current_user

from database import get_db
import models

router = APIRouter(prefix="/member", tags=["Team Member"])


# =========================
# 🔹 GET TEAM MEMBERS (VISA TEAM)
# =========================
@router.get("/team")
async def get_team_members(db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .join(models.Team)
        .options(
            selectinload(models.Volunteer.user)
        )
        .where(
            models.Role.role_name == "Team Member",
            models.Team.name == "Visa Team"
        )
    )

    members = result.scalars().all()

    return [
        {
            "id": m.id,
            "name": m.user.full_name,
            "photo": m.photo_path
        }
        for m in members
    ]


# =========================
# 🔹 GET MY PARTICIPANTS
# =========================
@router.get("/participants")
async def my_participants(
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # get volunteer id
    volunteer = (
        await db.execute(
            select(models.Volunteer)
            .where(models.Volunteer.user_id == user["userId"])  # ⚠️ FIXED KEY
        )
    ).scalars().first()

    if not volunteer:
        raise HTTPException(404, "Volunteer not found")

    result = await db.execute(
        select(models.VisaRequiredParticipants)
        .options(
            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.user),

            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.passport)
        )
        .where(models.VisaRequiredParticipants.assigned_to == volunteer.id)
    )

    records = result.scalars().all()

    return [
        {
            "participant_id": vrp.participant_id,
            "badge_id": vrp.participant.badge_id,
            "name": vrp.participant.user.full_name,
            "photo": vrp.participant.photo_path,
            "passport_file": vrp.participant.passport.file_path if vrp.participant.passport else None,
            "visa_file": vrp.visa_file,
            "visa_status": vrp.visa_status,
            "agency": vrp.agency,
            "locality": vrp.locality
        }
        for vrp in records
    ]


# =========================
# 🔹 UPDATE AGENCY & LOCALITY
# =========================
@router.post("/update-details")
async def update_details(
    participant_id: int = Form(...),
    agency: str = Form(...),
    locality: str = Form(...),
    db: AsyncSession = Depends(get_db)
):
    vrp = (
        await db.execute(
            select(models.VisaRequiredParticipants)
            .where(models.VisaRequiredParticipants.participant_id == participant_id)
        )
    ).scalars().first()

    if not vrp:
        raise HTTPException(404, "Record not found")

    vrp.agency = agency
    vrp.locality = locality

    await db.commit()

    return {"message": "Updated successfully"}


# =========================
# 🔹 UPLOAD VISA
# =========================
@router.post("/upload-visa")
async def upload_visa(
    participant_id: int = Form(...),
    visaFile: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    if visaFile.content_type != "application/pdf":
        raise HTTPException(400, "Only PDF allowed")

    file_path = f"uploads/visa/{visaFile.filename}"

    with open(file_path, "wb") as f:
        f.write(await visaFile.read())

    vrp = (
        await db.execute(
            select(models.VisaRequiredParticipants)
            .where(models.VisaRequiredParticipants.participant_id == participant_id)
        )
    ).scalars().first()

    vrp.visa_file = file_path
    vrp.visa_status = "Uploaded"

    await db.commit()

    return {"message": "Visa uploaded"}