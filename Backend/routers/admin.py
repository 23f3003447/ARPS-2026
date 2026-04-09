import models

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload,joinedload
from sqlalchemy import select, func
from utils.security import decrypt_data 
from utils.dependencies import get_current_user
from models import User, Participant, Volunteer
from schemas import VolunteerApproveRequest
from database import get_db
from email_utils import send_approval_email, send_rejection_email
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from collections import defaultdict

router = APIRouter(prefix="/admin", tags=["Admin - Volunteers"])

async def generate_badge(db, entity_type: str, prefix: str):
    """
    entity_type:
        - "main" → participant + volunteer
        - "accompanying" → separate

    prefix:
        - participant → ARPS2026VV / BH / PR / AR
        - volunteer → ARPS2026VT
        - accompanying → ARPS2026AC
    """

    # =========================
    # 🔒 LOCK COUNTER ROW
    # =========================
    result = await db.execute(
        select(models.BadgeCounter)
        .where(models.BadgeCounter.entity_type == entity_type)
        .with_for_update()
    )

    counter = result.scalars().first()

    # =========================
    # 🆕 FIRST TIME ENTRY
    # =========================
    if not counter:
        counter = models.BadgeCounter(
            entity_type=entity_type,
            last_number=0
        )
        db.add(counter)
        await db.flush()

    # =========================
    # 🔢 INCREMENT
    # =========================
    counter.last_number += 1
    new_number = counter.last_number

    # =========================
    # 🪪 FORMAT BADGE
    # =========================
    badge_id = f"{prefix}{new_number:04d}"

    return badge_id

def is_admin(user: User):
    v = user.volunteer
    return (
        v and
        v.team_id is None and
        v.role.role_name == "Admin"
    )

@router.get("/dashboard")
async def get_admin_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # =========================
    # 🔒 ADMIN CHECK
    # =========================
    if not is_admin(current_user):
        raise HTTPException(status_code=403, detail="Admin access required")

    volunteer = current_user.volunteer

    # =========================
    # 📊 TOTAL APPROVED PARTICIPANTS
    # =========================
    total_participants = await db.scalar(
        select(func.count(Participant.id))
        .where(Participant.approval_status == "Approved")
    )

    # =========================
    # 📊 TOTAL APPROVED VOLUNTEERS
    # =========================
    total_volunteers = await db.scalar(
        select(func.count(Volunteer.id))
        .where(Volunteer.approval_status == "Approved")
    )

    # =========================
    # ⏳ PENDING PARTICIPANTS (UNCHANGED)
    # =========================
    pending_participants = await db.scalar(
        select(func.count(Participant.id))
        .where(Participant.approval_status == "Pending")
    )

    # =========================
    # ⏳ PENDING VOLUNTEERS (UNCHANGED)
    # =========================
    pending_volunteers = await db.scalar(
        select(func.count(Volunteer.id))
        .where(Volunteer.approval_status == "Pending")
    )

    # =========================
    # 🪪 ADMIN INFO
    # =========================
    badge_id = current_user.badge_id
    photo_path = volunteer.photo_path

    # =========================
    # ✅ RESPONSE
    # =========================
    return {
        "badge_id": badge_id,
        "photo_path": photo_path,
        "total_participants": total_participants,   # now APPROVED only
        "total_volunteers": total_volunteers,       # now APPROVED only
        "pending_participants": pending_participants,
        "pending_volunteers": pending_volunteers,
    }

@router.get("/pending-approvals")
async def get_pending_approvals(db: AsyncSession = Depends(get_db)):

    # =========================
    # PARTICIPANTS
    # =========================
    participant_query = await db.execute(
        select(models.Participant)
        .where(models.Participant.approval_status == "Pending")
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.pranth),
        )
    )

    participants = participant_query.scalars().all()

    participant_data = [
        {
            "user_id": p.user_id,
            "name": p.user.full_name,
            "email": decrypt_data(p.user.email) if p.user.email else None,  # ✅ FIX
            "photo_path": p.photo_path,
            "pranth": p.pranth.name if p.pranth else None,
        }
        for p in participants
    ]


    # =========================
    # VOLUNTEERS
    # =========================
    volunteer_query = await db.execute(
        select(models.Volunteer)
        .where(models.Volunteer.approval_status == "Pending")
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.bhag),
            selectinload(models.Volunteer.vibhag),
        )
    )

    volunteers = volunteer_query.scalars().all()

    volunteer_data = [
        {
            "user_id": v.user_id,
            "name": v.user.full_name,
            "email": decrypt_data(v.user.email) if v.user.email else None,  # ✅ FIX
            "photo_path": v.photo_path,
            "bhag": v.bhag.name if v.bhag else None,
            "vibhag": v.vibhag.name if v.vibhag else None,
        }
        for v in volunteers
    ]

    return {
        "participants": participant_data,
        "volunteers": volunteer_data,
    }

@router.post("/approve/participant/{user_id}")
async def approve_participant(
    user_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):

    result = await db.execute(
        select(models.Participant)
        .where(models.Participant.user_id == user_id)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.category)
        )
    )
    participant = result.scalars().first()

    if not participant:
        raise HTTPException(404, "Participant not found")

    if participant.approval_status != "Pending":
        raise HTTPException(400, "Already processed")

    user = participant.user

    # =========================
    # 🔥 GENERATE BADGE (ONLY IF NOT EXISTS)
    # =========================
    if not user.badge_id:

        category_name = participant.category.name

        CATEGORY_CODE_MAP = {
            "Viswa Vibhag": "VV",
            "Bharat": "BH",
            "Pranth": "PR",
            "Arab Region": "AR"
        }

        code = CATEGORY_CODE_MAP.get(category_name)

        if not code:
            raise HTTPException(400, "Invalid category")

        prefix = f"ARPS2026{code}"

        badge = await generate_badge(db, "main", prefix)

        user.badge_id = badge  # ✅ FIXED

    # =========================
    # ✅ APPROVE
    # =========================
    participant.approval_status = "Approved"

    await db.commit()

    # =========================
    # 📧 EMAIL
    # =========================
    email = decrypt_data(user.email)

    background_tasks.add_task(
        send_approval_email,
        email,
        user.full_name,
        "Participant"
    )

    return {"message": "Participant approved + badge assigned"}

@router.post("/approve/volunteer/{user_id}")
async def approve_volunteer(
    user_id: int,
    background_tasks: BackgroundTasks,
    payload: VolunteerApproveRequest,
    db: AsyncSession = Depends(get_db),
):

    result = await db.execute(
        select(models.Volunteer)
        .where(models.Volunteer.user_id == user_id)
        .options(selectinload(models.Volunteer.user))
    )
    volunteer = result.scalars().first()

    if not volunteer:
        raise HTTPException(404, "Volunteer not found")

    if volunteer.approval_status != "Pending":
        raise HTTPException(400, "Already processed")

    # =========================
    # TEAM
    # =========================
    team_result = await db.execute(
        select(models.Team).where(models.Team.name == payload.team_name)
    )
    team = team_result.scalars().first()

    if not team:
        raise HTTPException(400, "Invalid team")

    user = volunteer.user

    # =========================
    # 🔥 GENERATE BADGE (ONLY ONCE)
    # =========================
    if not user.badge_id:

        prefix = "ARPS2026VT"

        badge = await generate_badge(db, "main", prefix)

        user.badge_id = badge  # ✅ FIXED

    # =========================
    # ✅ APPROVE
    # =========================
    volunteer.team_id = team.id
    volunteer.approval_status = "Approved"

    await db.commit()

    # =========================
    # 📧 EMAIL
    # =========================
    email = decrypt_data(user.email)

    background_tasks.add_task(
        send_approval_email,
        email,
        user.full_name,
        "Volunteer"
    )

    return {"message": "Volunteer approved + badge assigned"}

@router.post("/reject/participant/{user_id}")
async def reject_participant(
    user_id: int,
    reason: str = Query(...),  # 👈 GET reason from query params
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(models.Participant)
        .where(models.Participant.user_id == user_id)
        .options(selectinload(models.Participant.user))
    )
    participant = result.scalars().first()

    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")

    participant.approval_status = "Rejected"

    await db.commit()

    # =========================
    # EMAIL ❌
    # =========================
    user = participant.user
    email = decrypt_data(user.email)
    background_tasks.add_task(
        send_rejection_email,
        email,
        user.full_name,
        "Participant",
        reason=reason  # 👈 use dynamic reason
    )

    return {"message": "Participant rejected + email sent"}

@router.post("/reject/volunteer/{user_id}")
async def reject_volunteer(
    user_id: int,
    reason: str = Query(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):

    result = await db.execute(
        select(models.Volunteer)
        .where(models.Volunteer.user_id == user_id)
        .options(selectinload(models.Volunteer.user))
    )
    volunteer = result.scalars().first()

    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    volunteer.approval_status = "Rejected"

    await db.commit()

    # =========================
    # SEND EMAIL ❌
    # =========================
    user = volunteer.user
    email = decrypt_data(user.email)

    background_tasks.add_task(
        send_rejection_email,
        email,
        user.full_name,
        "Volunteer",
        reason=reason  # 👈 use dynamic reason"
    )


    return {"message": "Volunteer rejected + email sent"}

@router.get("/participants")
async def get_participants(db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.Participant)
        .where(models.Participant.approval_status == "Approved")
        .options(
            joinedload(models.Participant.user),
            joinedload(models.Participant.pranth),
        )
    )

    participants = result.scalars().all()

    # =========================
    # 🔹 VISA MAP
    # =========================
    visa_map = {}

    visa_result = await db.execute(
        select(models.VisaDetails)
    )
    visas = visa_result.scalars().all()

    for v in visas:
        visa_map[v.participant_id] = v.visa_status

    # =========================
    # 🔹 RESPONSE
    # =========================
    data = []

    for p in participants:
        user = p.user

        data.append({
            "name": user.full_name if user else None,
            "badge_id": user.badge_id if user else None,  # ✅ FIXED
            "profile_photo": p.photo_path,
            "pranth": p.pranth.name if p.pranth else None,
            "visa_status": visa_map.get(p.id),
            "created_at": p.created_at.date() if p.created_at else None
        })

    return data

@router.get("/team-overview")
async def admin_team_overview(
    name: str = Query(...),
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # GET TEAM
    # =========================
    team_result = await db.execute(
        select(models.Team).where(
            func.lower(models.Team.name) == name.lower()
        )
    )
    team = team_result.scalars().first()

    if not team:
        raise HTTPException(404, "Team not found")

    team_id = team.id

    # =========================
    # GET TEAM LEAD
    # =========================
    lead_result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.role)
        )
        .where(
            models.Volunteer.team_id == team_id,
            models.Role.role_name == "Team Lead"
        )
    )

    lead = lead_result.scalars().first()

    lead_data = None

    if lead:
        lead_data = {
            "volunteer_id": lead.id,
            "name": lead.user.full_name,
            "badge_id": lead.user.badge_id,
            "photo": lead.photo_path,
            "role": lead.role.role_name
        }

    # =========================
    # LOAD VOLUNTEERS (ALL)
    # =========================
    members_result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.role)
        )
        .where(
            models.Volunteer.team_id == team_id,
            models.Volunteer.approval_status == "Approved",
            models.Role.role_name == "Team Member" 
        )
    )

    members = members_result.scalars().all()

    # =========================
    # PARTICIPANT ASSIGNMENTS (FILTERED BY TEAM)
    # =========================
    p_result = await db.execute(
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

    p_assignments = p_result.scalars().all()

    # =========================
    # ACCOMPANYING ASSIGNMENTS
    # =========================
    a_result = await db.execute(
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

    a_assignments = a_result.scalars().all()

    # =========================
    # GROUP DATA
    # =========================
    grouped = defaultdict(list)

    # 🔹 PARTICIPANTS
    for a in p_assignments:
        p = a.participant

        if p.approval_status != "Approved":
            continue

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
            "visa_status": p.visa.visa_status if p.visa else "Pending",
            "can_edit": False   # 🔥 ADMIN = READ ONLY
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
            "visa_status": acc.visa.visa_status if acc.visa else "Pending",
            "can_edit": False   # 🔥 ADMIN = READ ONLY
        })

    # =========================
    # FINAL RESPONSE
    # =========================
    response = []

    for m in members:
        apps = grouped.get(m.id, [])

        response.append({
            "volunteer_id": m.id,
            "name": m.user.full_name,
            "role": m.role.role_name,
            "badge": m.user.badge_id,
            "photo": m.photo_path,
            "assigned_count": len(apps),
            "applications": apps
        })

    return {
    "lead": lead_data,
    "members": response
}
