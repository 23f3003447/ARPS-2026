import models
import pandas as pd
import re
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload,joinedload
from sqlalchemy import desc, select, func,  delete, case
from utils.security import decrypt_data 
from utils.dependencies import get_current_user, require_admin, protect_privileged_user
from models import User, Participant, Volunteer, Pranth
from schemas import VolunteerApproveRequest, BulkParticipantAccessUpdate, BulkMailSchema
from database import get_db
from email_utils import send_approval_email, send_rejection_email, send_bulk_email
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from collections import defaultdict
from fastapi.responses import StreamingResponse
from io import BytesIO
from datetime import date
from audit_utils import create_audit_log

router = APIRouter(prefix="/admin", tags=["Admin - Volunteers"])

async def generate_badge(db, entity_type: str, prefix: str):
    """
    entity_type:
        - "main" → participant + volunteer
        - "accompanying" → separate

    prefix:
        - participant → ARPS2027VV / BH / PR / AR
        - volunteer → ARPS2027VT
        - accompanying → ARPS2027AC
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

    if not user or user.is_blacklisted:
        return False

    volunteer = user.volunteer

    return bool(
        volunteer
        and volunteer.role
        and volunteer.team_id is None
        and volunteer.approval_status == "Approved"
        and volunteer.role.role_name in ["Master", "Admin"]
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
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    volunteer = current_user.volunteer


    # =========================
    # 📊 APPROVED PARTICIPANTS
    # =========================
    total_participants = await db.scalar(
        select(func.count(Participant.id))
        .where(
            Participant.approval_status == "Approved"
        )
    )


    # =========================
    # 📊 APPROVED VOLUNTEERS
    # =========================
    total_volunteers = await db.scalar(
        select(func.count(Volunteer.id))
        .where(
            Volunteer.approval_status == "Approved"
        )
    )


    # =========================
    # ⏳ PENDING PARTICIPANTS
    # =========================
    pending_participants = await db.scalar(
        select(func.count(Participant.id))
        .where(
            Participant.approval_status == "Pending"
        )
    )


    # =========================
    # ⏳ PENDING VOLUNTEERS
    # =========================
    pending_volunteers = await db.scalar(
        select(func.count(Volunteer.id))
        .where(
            Volunteer.approval_status == "Pending"
        )
    )


    # =========================
    # ❌ REJECTED COUNT
    # =========================
    pending_rejections = await db.scalar(
        select(func.count(Participant.id))
        .where(
            Participant.approval_status == "Rejected"
        )
    )


    # =========================
    # 📊 PRANTH GENDER SUMMARY
    # =========================

    result = await db.execute(
        select(
            Pranth.name.label("pranth"),

            func.sum(
                case(
                    (
                        Participant.gender == "Female",
                        1
                    ),
                    else_=0
                )
            ).label("female"),

            func.sum(
                case(
                    (
                        Participant.gender == "Male",
                        1
                    ),
                    else_=0
                )
            ).label("male")

        )
        .join(
            Participant,
            Participant.pranth_id == Pranth.id
        )
        .where(
            Participant.approval_status == "Approved"
        )
        .group_by(
            Pranth.name
        )
        .order_by(
            Pranth.name
        )
    )


    pranth_summary = []

    for row in result:
        pranth_summary.append({
            "pranth": row.pranth,
            "female": row.female,
            "male": row.male
        })


    # =========================
    # 🪪 ADMIN INFO
    # =========================

    return {
        "badge_id": current_user.badge_id,

        "photo_path": (
            volunteer.photo_path 
            if volunteer 
            else None
        ),

        "total_participants": total_participants,
        "total_volunteers": total_volunteers,

        "pending_participants": pending_participants,
        "pending_volunteers": pending_volunteers,

        "pending_rejections": pending_rejections,

        "pranth_summary": pranth_summary
    }

@router.get("/pending-approvals", dependencies=[Depends(require_admin)])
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
            "current_responsibility": p.current_responsibility,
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

@router.post("/approve/participant/{user_id}", dependencies=[Depends(require_admin)])
async def approve_participant(
    user_id: int,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):

    await protect_privileged_user(user_id, db)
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

        
        # ======================================
        # DYNAMIC PARTICIPANT BADGE GENERATION
        # ======================================

        category = await db.get(

            models.ParticipantCategory,

            participant.participant_category_id
        )

        if not category:

            raise HTTPException(

                status_code=400,

                detail="Participant category not found"
            )

        code = category.badge_code

        if not code or not re.fullmatch(
            r"[A-Z]{2}",
            code
        ):

            raise HTTPException(

                status_code=400,

                detail="Invalid participant category badge code"
            )

        if code in {"MA", "AD", "VT", "AC"}:

            raise HTTPException(

                status_code=400,

                detail="Participant badge code is reserved"
            )

        prefix = f"AR2027{code}"

        badge = await generate_badge(

            db,

            "main",

            prefix
        )

        user.badge_id = badge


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

@router.post("/approve/volunteer/{user_id}", dependencies=[Depends(require_admin)])
async def approve_volunteer(
    user_id: int,
    background_tasks: BackgroundTasks,
    payload: VolunteerApproveRequest,
    db: AsyncSession = Depends(get_db),
):

    await protect_privileged_user(user_id, db)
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
        select(models.Team)
        .where(
            models.Team.name == payload.team_name
        )
        .with_for_update()
    )
    team = team_result.scalars().first()

    if not team:
        raise HTTPException(400, "Invalid team")

    user = volunteer.user

    # =========================
    # 🔥 GENERATE BADGE (ONLY ONCE)
    # =========================
    if not user.badge_id:

        prefix = "AR2027VT"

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

@router.post("/reject/participant/{user_id}", dependencies=[Depends(require_admin)])
async def reject_participant(
    user_id: int,
    reason: str = Query(...),  # 👈 GET reason from query params
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):
    await protect_privileged_user(user_id, db)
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

@router.post("/reject/volunteer/{user_id}", dependencies=[Depends(require_admin)])
async def reject_volunteer(
    user_id: int,
    reason: str = Query(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):

    await protect_privileged_user(user_id, db)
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

@router.get("/participants", dependencies=[Depends(require_admin)])
async def get_participants(db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.Participant)
        .where(models.Participant.approval_status == "Approved")
        .options(
            joinedload(models.Participant.user),
            joinedload(models.Participant.pranth),
            joinedload(models.Participant.passport),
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
            "user_id": p.user_id,  # ✅ Added
            "name": user.full_name if user else None,
            "badge_id": user.badge_id if user else None,
            "profile_photo": p.photo_path,
            "pranth": p.pranth.name if p.pranth else None,
            "permanent_address": p.permanent_address,
            "current_responsibility": p.current_responsibility,
            "created_at": p.created_at.date() if p.created_at else None,
            "participant_id": p.id,
            "visa_required": p.visa_required,
            "has_food_preference": p.has_food_preference,
            "food_preferences": (decrypt_data(p.food_preferences)if p.food_preferences else None),
            "medical_notes": (decrypt_data(p.medical_notes)if p.medical_notes else None),
            "visa_status": (
                (visa_map.get(p.id) or "Pending")
                if p.visa_required is True
                else "Not Required"
                if p.visa_required is False
                else "Not Set"
            ),
        })

    return data

@router.get("/volunteer-management", dependencies=[Depends(require_admin)])
async def volunteer_management(
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 📥 FETCH VOLUNTEERS (LATEST FIRST)
        # =========================
        result = await db.execute(
            select(models.Volunteer)
            .options(
                joinedload(models.Volunteer.user),
                joinedload(models.Volunteer.team),
                joinedload(models.Volunteer.vibhag),
                joinedload(models.Volunteer.bhag),
                joinedload(models.Volunteer.role),
            )
            .where(models.Volunteer.approval_status == "Approved")
            .order_by(desc(models.Volunteer.created_at))  # 🔥 THIS LINE
        )

        volunteers = result.scalars().all()

        # =========================
        # 📊 RESPONSE
        # =========================
        data = []

        for v in volunteers:
            u = v.user

            data.append({
    "volunteer_id": v.id,
    "photo_path": v.photo_path,
    "full_name": u.full_name if u else None,
    "badge_id": u.badge_id if u else None,

    "vibhag": v.vibhag.name if v.vibhag else None,
    "bhag": v.bhag.name if v.bhag else None,
    "yoga": v.yoga,

    "team_id": v.team_id,
    "team": v.team.name if v.team else None,
    "role": v.role.role_name if v.role else None,

    "can_promote": bool(
        u
        and not u.is_blacklisted
        and v.team_id is not None
        and v.role
        and v.role.role_name == "Team Member"
        and v.approval_status == "Approved"
    )
})

        return data

    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))

@router.get("/team-overview", dependencies=[Depends(require_admin)])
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

@router.get("/export-participants")
async def export_participants_excel(
    user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔒 ADMIN CHECK
        # =========================
        if not is_admin(user):
            raise HTTPException(403, "Only admin can export data")

        # =========================
        # 📥 FETCH DATA
        # =========================
        result = await db.execute(
            select(models.Participant)
            .options(
                joinedload(models.Participant.user),
                joinedload(models.Participant.category),
                joinedload(models.Participant.pranth),
                joinedload(models.Participant.country),
            )
        )

        participants = result.unique().scalars().all()

        # =========================
        # 📊 BUILD DATA LIST
        # =========================
        rows = []

        for p in participants:
            u = p.user

            rows.append({
                "full_name": u.full_name if u else None,
                "mobile_code": u.mobile_code if u else None,
                "mobile_number": decrypt_data(u.mobile_number) if u and u.mobile_number else None,
                "whatsapp_code": u.whatsapp_code if u else None,
                "whatsapp_number": decrypt_data(u.whatsapp_number) if u and u.whatsapp_number else None,
                "badge_id": u.badge_id if u else None,

                "email": decrypt_data(u.email) if u and u.email else None,

                "participant_category": p.category.name if p.category else None,
                "dob": p.dob.strftime("%d/%m/%Y") if p.dob else None,
                "gender": p.gender,
                "current_responsibility": p.current_responsibility,
                "permanent_address": p.permanent_address,

                "pranth": p.pranth.name if p.pranth else None,
                "country": p.country.name if p.country else None,
                "approval_status": p.approval_status,

                "created_at": (
                    p.created_at.strftime("%d/%m/%Y %H:%M:%S")
                    if p.created_at else None
                )
            })

        # =========================
        # 📄 CREATE EXCEL
        # =========================
        df = pd.DataFrame(rows)

        output = BytesIO()
        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Participants")

        output.seek(0)

        # =========================
        # 📤 SEND FILE
        # =========================
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=participants_export.xlsx"
            }
        )

    except Exception as e:
        import traceback
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@router.get("/export-volunteers")
async def export_volunteers(
    current_user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔒 AUTH CHECK
        # =========================
        if not current_user or not current_user.volunteer:
            raise HTTPException(403, "Access denied")

        # Get role
        role_result = await db.execute(
            select(models.Role).where(
                models.Role.id == current_user.volunteer.role_id
            )
        )
        role = role_result.scalars().first()

        if not role:
            raise HTTPException(403, "Invalid role")

        # =========================
        # 📥 FETCH DATA
        # =========================
        query = (
            select(models.Volunteer)
            .options(
                selectinload(models.Volunteer.user),
                selectinload(models.Volunteer.role),
                selectinload(models.Volunteer.team),
                selectinload(models.Volunteer.vibhag),
                selectinload(models.Volunteer.bhag)
            )
        )

        # Admin → all
        if role.role_name in ["Master", "Admin"]:
            pass

        # Team Lead → only team
        elif role.role_name == "Team Lead":
            query = query.where(
                models.Volunteer.team_id == current_user.volunteer.team_id
            )

        else:
            raise HTTPException(403, "Not allowed")

        result = await db.execute(query)
        volunteers = result.scalars().all()

        # =========================
        # 📊 PREPARE DATA
        # =========================
        rows = []

        for v in volunteers:
            u = v.user

            rows.append({
                "full_name": u.full_name if u else None,
                "badge_id": u.badge_id if u else None,

                "email": decrypt_data(u.email) if u and u.email else None,
                "mobile_code": u.mobile_code if u else None,
                "mobile_number": decrypt_data(u.mobile_number) if u and u.mobile_number else None,

                "whatsapp_code": u.whatsapp_code if u else None,
                "whatsapp_number": decrypt_data(u.whatsapp_number) if u and u.whatsapp_number else None,
                "approval_status": v.approval_status,

                "role": v.role.role_name if v.role else None,
                "team": v.team.name if v.team else None,
                "vibhag": v.vibhag.name if v.vibhag else None,
                "bhag": v.bhag.name if v.bhag else None,
                "yoga": v.yoga,
                "created_at": (
                    v.created_at.strftime("%d/%m/%Y %H:%M:%S")
                    if v.created_at else None
                )
            })

        # =========================
        # 📄 CREATE EXCEL
        # =========================
        df = pd.DataFrame(rows)

        output = BytesIO()

        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Volunteers")

        output.seek(0)

        # =========================
        # 📤 SEND FILE
        # =========================
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=volunteers.xlsx"
            }
        )

    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))

@router.get("/export-accompanying")
async def export_accompanying(
    current_user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔒 ADMIN CHECK (recommended)
        # =========================
        if not current_user or not current_user.volunteer:
            raise HTTPException(403, "Access denied")

        role_result = await db.execute(
            select(models.Role).where(
                models.Role.id == current_user.volunteer.role_id
            )
        )
        role = role_result.scalars().first()

        if not role or role.role_name not in ["Master", "Admin"]:
            raise HTTPException(403, "Only admin can export")

        # =========================
        # 📥 FETCH DATA
        # =========================
        result = await db.execute(
            select(models.Accompanying)
            .options(
                selectinload(models.Accompanying.participant)
                .selectinload(models.Participant.user)
            )
        )

        accompanyings = result.scalars().all()

        # =========================
        # 📊 PREPARE DATA
        # =========================
        rows = []

        for acc in accompanyings:
            participant = acc.participant
            user = participant.user if participant else None

            rows.append({
                # 🔹 ACCOMPANYING
                "accompanying_name": acc.full_name,
                "accompanying_badge_id": acc.badge_id,
                "dob": acc.dob.strftime("%d/%m/%Y") if acc.dob else None,
                "gender": acc.gender,
                "medical_notes": acc.medical_notes,
                "food_preference": acc.food_preference,
                "remarks": acc.remarks,
                "created_at": (
                    acc.created_at.strftime("%d/%m/%Y %H:%M:%S")
                    if acc.created_at else None
                ),

                # 🔹 PARTICIPANT (IMPORTANT)
                "participant_name": user.full_name if user else None,
                "participant_badge_id": user.badge_id if user else None,
                **(participant.accompanying_shared_details()if participant else {}),
            })

        # =========================
        # 📄 CREATE EXCEL
        # =========================
        df = pd.DataFrame(rows)

        output = BytesIO()

        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Accompanying")

        output.seek(0)

        # =========================
        # 📤 SEND FILE
        # =========================
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=accompanying.xlsx"
            }
        )

    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))
    
@router.get("/export-visa-team")
async def export_visa_team(
    current_user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔒 ACCESS CHECK
        # =========================
        if not current_user or not current_user.volunteer:
            raise HTTPException(403, "Access denied")

        # =========================
        # 📥 FETCH DATA
        # =========================
        result = await db.execute(
            select(models.Participant)
            .options(
                selectinload(models.Participant.user),
                selectinload(models.Participant.passport),
                selectinload(models.Participant.visa)
            )
            .where(
                models.Participant.approval_status == "Approved",
                models.Participant.visa_required == True
            )
        )

        participants = result.scalars().all()

        # =========================
        # 🔍 ASSIGNMENT MAP
        # =========================
        assign_result = await db.execute(
            select(models.VisaParticipantAssignment)
            .options(
                selectinload(models.VisaParticipantAssignment.volunteer)
                .selectinload(models.Volunteer.user)
            )
        )

        assignments = assign_result.scalars().all()

        assignment_map = {
            a.participant_id: a.volunteer
            for a in assignments
        }

        # =========================
        # 📊 PREPARE DATA
        # =========================
        rows = []

        for p in participants:
            u = p.user
            passport = p.passport
            visa = p.visa
            volunteer = assignment_map.get(p.id)

            # 🔹 AGE CALCULATION
            age = None
            if p.dob:
                today = date.today()
                age = today.year - p.dob.year - (
                    (today.month, today.day) < (p.dob.month, p.dob.day)
                )

            rows.append({
                "full_name": u.full_name if u else None,
                "dob": p.dob.strftime("%d/%m/%Y") if p.dob else None,
                "age": age,
                "gender": p.gender,

                "email": decrypt_data(u.email) if u and u.email else None,
                "mobile_code": u.mobile_code if u else None,
                "mobile_number": decrypt_data(u.mobile_number) if u and u.mobile_number else None,

                "whatsapp_code": u.whatsapp_code if u else None,
                "whatsapp_number": decrypt_data(u.whatsapp_number) if u and u.whatsapp_number else None,

                # 🔹 PASSPORT
                "passport_number": decrypt_data(passport.passport_number) if passport and passport.passport_number else None,
                "date_of_issue": passport.date_of_issue.strftime("%d/%m/%Y") if passport and passport.date_of_issue else None,
                "date_of_expiry": passport.date_of_expiry.strftime("%d/%m/%Y") if passport and passport.date_of_expiry else None,
                "place_of_issue": passport.place_of_issue if passport else None,

                # 🔹 VISA
                "visa_required": p.visa_required,
                "visa_status": visa.visa_status if visa else None,
                "agency": visa.agency if visa else None,
                "locality": visa.locality if visa else None,

                # 🔹 ASSIGNMENT
                "assigned_to_name": volunteer.user.full_name if volunteer and volunteer.user else None,
                "assigned_to_badge": volunteer.user.badge_id if volunteer and volunteer.user else None,
            })

        # =========================
        # 📄 CREATE EXCEL
        # =========================
        df = pd.DataFrame(rows)

        output = BytesIO()

        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Visa Team")

        output.seek(0)

        # =========================
        # 📤 SEND FILE
        # =========================
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": "attachment; filename=visa_team.xlsx"
            }
        )

    except Exception as e:
        print("ERROR:", e)
        raise HTTPException(500, str(e))

@router.get("/participant-access")
async def get_participant_access(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 🔒 ADMIN CHECK
    if not is_admin(current_user):
        raise HTTPException(403, "Admin access required")

    result = await db.execute(
        select(Participant)
        .options(
            selectinload(Participant.user),
            selectinload(Participant.pranth)
        )
        .where(Participant.approval_status == "Approved")
    )

    participants = result.scalars().all()

    data = []

    for p in participants:
        u = p.user

        data.append({
            "user_id": p.user_id,
            "name": u.full_name if u else None,
            "badge_id": u.badge_id if u else None,
            "photo": p.photo_path,
            "pranth": p.pranth.name if p.pranth else None,
            "current_responsibility": p.current_responsibility,
            "pranth_viewer": p.pranth_viewer,
            "arab_viewer": p.arab_viewer
        })

    return data

@router.post("/participant-access")
async def update_participant_access_bulk(
    payload: BulkParticipantAccessUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 🔒 ADMIN CHECK
    if not is_admin(current_user):
        raise HTTPException(403, "Admin access required")

    if not payload.updates:
        raise HTTPException(400, "No data provided")

    # =========================
    # 🔍 VALIDATION
    # =========================
    for item in payload.updates:
        if item.pranth_viewer and item.arab_viewer:
            raise HTTPException(
                400,
                f"User {item.user_id} cannot have both access types"
            )

    # =========================
    # 📥 FETCH ALL PARTICIPANTS
    # =========================
    user_ids = [item.user_id for item in payload.updates]

    result = await db.execute(
        select(Participant).where(Participant.user_id.in_(user_ids))
    )

    participants = result.scalars().all()

    participant_map = {
        p.user_id: p for p in participants
    }

    # =========================
    # 🔄 UPDATE LOOP
    # =========================
    for item in payload.updates:
        participant = participant_map.get(item.user_id)

        if not participant:
            continue  # or raise error if you want strict validation

        # 🔥 enforce mutual exclusivity
        if item.pranth_viewer:
            participant.pranth_viewer = True
            participant.arab_viewer = False

        elif item.arab_viewer:
            participant.pranth_viewer = False
            participant.arab_viewer = True

        else:
            # no access
            participant.pranth_viewer = False
            participant.arab_viewer = False

    # =========================
    # 💾 COMMIT ONCE
    # =========================
    await db.commit()

    return {
        "message": "Participant access updated successfully"
    }

@router.post("/send-bulk-mail")
async def send_bulk_mail(
    payload: BulkMailSchema,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        # =========================
        # ADMIN CHECK
        # =========================
        if not is_admin(current_user):
            raise HTTPException(
                status_code=403,
                detail="Admin access required"
            )

        # =========================
        # FETCH USERS
        # =========================
        users = []

        # PARTICIPANTS
        if payload.target == "participants":

            result = await db.execute(
                select(models.Participant)
                .options(
                    selectinload(models.Participant.user)
                )
                .where(
                    models.Participant.approval_status == "Approved"
                )
            )

            participants = result.scalars().all()

            for participant in participants:

                if not participant.user:
                    continue

                users.append({
                    "name": participant.user.full_name,
                    "email": decrypt_data(participant.user.email)
                })

        # VOLUNTEERS
        elif payload.target == "volunteers":

            result = await db.execute(
                select(models.Volunteer)
                .options(
                    selectinload(models.Volunteer.user)
                )
                .where(
                    models.Volunteer.approval_status == "Approved"
                )
            )

            volunteers = result.scalars().all()

            for volunteer in volunteers:

                if not volunteer.user:
                    continue

                users.append({
                    "name": volunteer.user.full_name,
                    "email": decrypt_data(volunteer.user.email)
                })

        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid target"
            )

        # =========================
        # SEND MAILS
        # =========================
        success_count = 0

        for user in users:

            if not user["email"]:
                continue

            background_tasks.add_task(
                send_bulk_email,
                user["email"],
                user["name"],
                payload.subject,
                payload.message
            )

            success_count += 1

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="SEND",
            module="BULK_MAIL",
            description=f"Sent bulk mail to {success_count} participants"
        )

        return {
            "message": f"Bulk mail queued successfully for {success_count} users"
        }

    except HTTPException:
        raise

    except Exception as e:

        print("BULK MAIL ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.get("/audit-logs")
async def get_audit_logs(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        if not is_admin(current_user):
            raise HTTPException(403, "Admin access required")

        result = await db.execute(
            select(models.AdminAuditLog)
            .options(
                selectinload(models.AdminAuditLog.admin)
            )
            .order_by(
                models.AdminAuditLog.created_at.desc()
            )
        )

        logs = result.scalars().all()

        data = []

        for log in logs:

            data.append({
                "id": log.id,

                "admin_name": (
                    log.admin.full_name
                    if log.admin
                    else "Unknown"
                ),

                "action_type": log.action_type,

                "module": log.module,

                "description": log.description,

                "created_at": log.created_at
            })

        return data

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.delete("/{user_id}")
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:
        # =========================
        # 🔒 ADMIN CHECK
        # =========================
        if not is_admin(current_user):
            raise HTTPException(
                status_code=403,
                detail="Admin access required"
            )


        # prevent admin deleting himself
        if current_user.id == user_id:
            raise HTTPException(
                status_code=400,
                detail="You cannot delete yourself"
            )
        await protect_privileged_user(user_id, db)

        # =========================
        # FETCH USER
        # =========================
        result = await db.execute(
            select(models.User)
            .options(
                selectinload(models.User.participant),
                selectinload(models.User.volunteer)
            )
            .where(models.User.id == user_id)
        )

        user = result.scalars().first()


        if not user:
            raise HTTPException(
                status_code=404,
                detail="User not found"
            )


        # =========================
        # DELETE PARTICIPANT DATA
        # =========================
        if user.participant:

            participant_id = user.participant.id


            # visa assignments
            await db.execute(
                delete(models.VisaParticipantAssignment)
                .where(
                    models.VisaParticipantAssignment.participant_id
                    ==
                    participant_id
                )
            )


            # passport
            await db.execute(
                delete(models.PassportDetails)
                .where(
                    models.PassportDetails.participant_id
                    ==
                    participant_id
                )
            )


            # visa details
            await db.execute(
                delete(models.VisaDetails)
                .where(
                    models.VisaDetails.participant_id
                    ==
                    participant_id
                )
            )


            # accompanying
            accompanyings = await db.execute(
                select(models.Accompanying)
                .where(
                    models.Accompanying.participant_id
                    ==
                    participant_id
                )
            )

            for acc in accompanyings.scalars().all():

                await db.execute(
                    delete(models.AccompanyingPassportDetails)
                    .where(
                        models.AccompanyingPassportDetails.accompanying_id
                        ==
                        acc.id
                    )
                )


                await db.execute(
                    delete(models.AccompanyingVisaDetails)
                    .where(
                        models.AccompanyingVisaDetails.accompanying_id
                        ==
                        acc.id
                    )
                )


                await db.delete(acc)


            await db.delete(user.participant)



        # =========================
        # DELETE VOLUNTEER DATA
        # =========================
        if user.volunteer:

            volunteer_id = user.volunteer.id


            await db.execute(
                delete(models.VisaParticipantAssignment)
                .where(
                    models.VisaParticipantAssignment.volunteer_id
                    ==
                    volunteer_id
                )
            )


            await db.execute(
                delete(models.VisaAccompanyingAssignment)
                .where(
                    models.VisaAccompanyingAssignment.volunteer_id
                    ==
                    volunteer_id
                )
            )


            await db.delete(user.volunteer)



        # =========================
        # DELETE USER
        # =========================
        await db.delete(user)


        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="DELETE",
            module="USER",
            description=f"Deleted user {user.full_name}"
        )


        await db.commit()


        return {
            "message": "User deleted successfully"
        }


    except HTTPException:
        await db.rollback()
        raise


    except Exception as e:
        await db.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.get("/rejected-users")
async def get_rejected_users(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):

    # =========================
    # ADMIN CHECK
    # =========================

    if not is_admin(current_user):
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )


    # =========================
    # REJECTED PARTICIPANTS
    # =========================

    participant_result = await db.execute(
        select(models.Participant)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.pranth)
        )
        .where(
            models.Participant.approval_status == "Rejected"
        )
    )


    participants = []

    for p in participant_result.scalars().all():
        participants.append({

            "user_id": p.user.id,

            "name": p.user.full_name,

            "email": (
                decrypt_data(p.user.email)
                if p.user.email
                else None
            ),

            "photo_path": p.photo_path,

            "pranth": (
                p.pranth.name
                if p.pranth
                else None
            )
        })



    # =========================
    # REJECTED VOLUNTEERS
    # =========================

    volunteer_result = await db.execute(
        select(models.Volunteer)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.vibhag),
            selectinload(models.Volunteer.bhag)
        )
        .where(
            models.Volunteer.approval_status == "Rejected"
        )
    )


    volunteers = []


    for v in volunteer_result.scalars().all():

        volunteers.append({

            "user_id": v.user.id,

            "name": v.user.full_name,

            "email": v.user.email,

            "photo_path": v.photo_path,

            "vibhag": (
                v.vibhag.name
                if v.vibhag
                else None
            ),

            "bhag": (
                v.bhag.name
                if v.bhag
                else None
            )
        })


    return {
        "participants": participants,
        "volunteers": volunteers
    }

@router.delete("/delete/participant/{user_id}")
async def delete_rejected_participant(
    user_id:int,
    db:AsyncSession = Depends(get_db),
    current_user:models.User = Depends(get_current_user)
):

    await protect_privileged_user(user_id, db)
    if not is_admin(current_user):
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )


    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.participant)
        )
        .where(
            models.User.id == user_id
        )
    )


    user = result.scalars().first()


    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )


    if not user.participant:
        raise HTTPException(
            status_code=404,
            detail="Participant not found"
        )



    participant_id = user.participant.id


    # delete assignments
    await db.execute(
        delete(models.VisaParticipantAssignment)
        .where(
            models.VisaParticipantAssignment.participant_id
            ==
            participant_id
        )
    )


    # delete passport
    await db.execute(
        delete(models.PassportDetails)
        .where(
            models.PassportDetails.participant_id
            ==
            participant_id
        )
    )


    # delete visa
    await db.execute(
        delete(models.VisaDetails)
        .where(
            models.VisaDetails.participant_id
            ==
            participant_id
        )
    )


    # accompanying people
    acc_result = await db.execute(
        select(models.Accompanying)
        .where(
            models.Accompanying.participant_id
            ==
            participant_id
        )
    )


    for acc in acc_result.scalars().all():


        await db.execute(
            delete(models.AccompanyingPassportDetails)
            .where(
                models.AccompanyingPassportDetails.accompanying_id
                ==
                acc.id
            )
        )


        await db.execute(
            delete(models.AccompanyingVisaDetails)
            .where(
                models.AccompanyingVisaDetails.accompanying_id
                ==
                acc.id
            )
        )


        await db.delete(acc)



    await db.delete(user.participant)

    await db.delete(user)


    await create_audit_log(
        db,
        current_user.id,
        "DELETE",
        "PARTICIPANT",
        f"Deleted rejected participant {user.full_name}"
    )


    await db.commit()


    return {
        "message":
        "Participant deleted successfully"
    }
