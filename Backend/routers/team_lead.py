from fastapi import APIRouter, Depends, HTTPException, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from database import get_db
import models
from utils.dependencies import get_current_user
from utils.security import decrypt_data

router = APIRouter(prefix="/lead", tags=["Team Lead"])


# 🔹 PROFILE
@router.get("/profile")
async def lead_profile(
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(models.Volunteer)
        .options(selectinload(models.Volunteer.user))
        .where(models.Volunteer.user_id == int(user["sub"]))
    )

    lead = result.scalars().first()

    # ✅ FIX: prevent silent failure
    if not lead:
        raise HTTPException(status_code=404, detail="Lead profile not found")

    return {
        "name": lead.user.full_name,
        "email": decrypt_data(lead.user.email),
        "photo": lead.photo_path
    }


# 🔹 TEAM MEMBERS
@router.get("/members")
async def get_members(
    user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    lead_result = await db.execute(
        select(models.Volunteer)
        .where(models.Volunteer.user_id == int(user["sub"]))
    )

    lead = lead_result.scalars().first()

    # ✅ FIX: critical
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    members_result = await db.execute(
        select(models.Volunteer)
        .options(selectinload(models.Volunteer.user))
        .join(models.Role, models.Volunteer.role_id == models.Role.id)
        .where(
            models.Volunteer.team_id == lead.team_id,
            models.Role.role_name == "Team Member"
        )
    )

    members = members_result.scalars().all()

    return [
        {
            "id": m.id,
            "name": m.user.full_name,
            "photo": m.photo_path
        }
        for m in members
    ]


# 🔹 PARTICIPANTS UNDER MEMBER
@router.get("/member/{member_id}/participants")
async def member_participants(member_id: int, db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.VisaRequiredParticipants)
        .options(
            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.user)
        )
        .where(models.VisaRequiredParticipants.assigned_to == member_id)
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
            "visa_status": vrp.visa_status
        }
        for vrp in records
    ]


# 🔹 UNASSIGNED PARTICIPANTS
@router.get("/unassigned")
async def unassigned_participants(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(models.VisaRequiredParticipants)
        .options(
            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.user)
        )
        .where(models.VisaRequiredParticipants.assigned_to == None)
    )

    records = result.scalars().all()

    return [
        {
            "participant_id": vrp.participant_id,
            "badge_id": vrp.participant.badge_id,
            "name": vrp.participant.user.full_name,
            "photo": vrp.participant.photo_path
        }
        for vrp in records
    ]

# 🔹 ASSIGN PARTICIPANT
@router.post("/assign")
async def assign_participant(
    participant_id: int = Form(...),
    member_id: int = Form(...),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(models.VisaRequiredParticipants)
        .where(models.VisaRequiredParticipants.participant_id == participant_id)
    )

    record = result.scalars().first()

    if not record:
        raise HTTPException(status_code=404, detail="Record not found")

    record.assigned_to = member_id

    await db.commit()

    return {"message": "Assigned successfully"}