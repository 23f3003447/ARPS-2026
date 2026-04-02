from ast import Dict

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import Session, selectinload
from email_utils import send_approval_email, send_rejection_email
from schemas import VolunteerApproveRequest
import models
from database import get_db
from utils.security import decrypt_data 
from utils.dependencies import get_current_user
from fastapi import UploadFile, File, Form, HTTPException, Depends
from utils.file_handler import save_file
from collections import defaultdict

router = APIRouter(prefix="/admin", tags=["Admin - Volunteers"])

    
# @router.get("/dashboard/participants")
# async def get_participants(db: AsyncSession = Depends(get_db)):
#     result = await db.execute(
#         select(models.Participant)
#         .options(
#             selectinload(models.Participant.user),
#             selectinload(models.Participant.country),
#             selectinload(models.Participant.pranth),
#             selectinload(models.Participant.visa)
#         )
#     )

#     participants = result.scalars().all()

#     data = []

#     for p in participants:
#         # VISA LOGIC
#         if not p.visa_required:
#             visa_status = "---"
#         elif not p.visa:
#             visa_status = "Pending"
#         else:
#             visa_status = "Approved"

#         data.append({
#             "badge_id": p.badge_id,
#             "photo": p.photo_path,
#             "full_name": p.user.full_name,
#             "pranth": p.pranth.name if p.pranth else None,
#             "country": p.country.name if p.country else None,
#             "visa_status": visa_status
#         })

#     return data

# @router.get("/teams")
# async def get_teams():
#     return [
#         {"name": "Visa"},
#         {"name": "Travel"},
#         {"name": "Accommodation"}
#     ]

# @router.get("/teams/visa")
# async def visa_team_dashboard(db: AsyncSession = Depends(get_db)):
#     # TEAM LEAD
#     lead_result = await db.execute(
#         select(models.Volunteer)
#         .join(models.User, models.Volunteer.user_id == models.User.id)
#         .join(models.Role, models.Volunteer.role_id == models.Role.id)
#         .join(models.Team, models.Volunteer.team_id == models.Team.id)
#         .options(
#             selectinload(models.Volunteer.user),
#             selectinload(models.Volunteer.vibhag),
#             selectinload(models.Volunteer.bhag),
#             selectinload(models.Volunteer.role),
#             selectinload(models.Volunteer.team)
#         )
#         .where(
#             models.Role.role_name == "Team Lead",
#             models.Team.name == "Visa"
#         )
#     )

#     lead = lead_result.scalars().first()

#     # TEAM MEMBERS
#     members_result = await db.execute(
#         select(models.Volunteer)
#         .join(models.User, models.Volunteer.user_id == models.User.id)
#         .join(models.Role, models.Volunteer.role_id == models.Role.id)
#         .join(models.Team, models.Volunteer.team_id == models.Team.id)
#         .options(
#             selectinload(models.Volunteer.user),
#             selectinload(models.Volunteer.vibhag),
#             selectinload(models.Volunteer.bhag),
#             selectinload(models.Volunteer.role),
#             selectinload(models.Volunteer.team)
#         )
#         .where(
#             models.Role.role_name == "Team Member",
#             models.Team.name == "Visa"
#         )
#     )

#     members = members_result.scalars().all()

#     return {
#         "lead": {
#             "badge_id": lead.badge_id,
#             "name": lead.user.full_name,
#             "photo": lead.photo_path,
#             "vibhag": lead.vibhag.name if lead.vibhag else None,
#             "bhag": lead.bhag.name if lead.bhag else None,
#             "yoga": lead.yoga
#         } if lead else None,

#         "members": [
#             {
#                 "id": m.id,
#                 "badge_id": m.badge_id,
#                 "name": m.user.full_name,
#                 "photo": m.photo_path,
#                 "vibhag": m.vibhag.name if m.vibhag else None,
#                 "bhag": m.bhag.name if m.bhag else None,
#                 "yoga": m.yoga
#             }
#             for m in members
#         ]
#     }

# @router.get("/teams/visa/member/{member_id}")
# async def get_member_participants(member_id: int, db: AsyncSession = Depends(get_db)):

#     result = await db.execute(
#         select(models.VisaDetails)
#         .options(
#             selectinload(models.VisaDetails.participant)
#             .selectinload(models.Participant.user),

#             selectinload(models.VisaDetails.participant)
#             .selectinload(models.Participant.passport),

#             selectinload(models.VisaDetails.participant)
#             .selectinload(models.Participant.visa),
#         )
#         .where(models.VisaDetails.volunteer_id == member_id)
#     )

#     assignments = result.scalars().all()

#     data = []

#     for a in assignments:
#         p = a.participant

#         data.append({
#             "participant_id": p.id,
#             "badge_id": p.badge_id,
#             "name": p.user.full_name,
#             "photo": p.photo_path,
#             "passport_file": p.passport.file_path if p.passport else None,
#             "visa_file": p.visa.file_path if p.visa else None
#         })

#     return data

# @router.get("/pending-volunteers")
# async def get_pending_volunteers(db: AsyncSession = Depends(get_db)):

#     result = await db.execute(
#         select(models.Volunteer)
#         .options(
#             selectinload(models.Volunteer.user),
#             selectinload(models.Volunteer.vibhag),
#             selectinload(models.Volunteer.bhag)
#         )
#         .where(models.Volunteer.approval_status == "Pending")
#     )

#     volunteers = result.scalars().all()

#     response = []

#     for v in volunteers:
#         response.append({
#             "volunteerId": v.id,
#             "fullName": v.user.full_name,
#             "email": decrypt_data(v.user.email),
#             "mobile": f"{v.user.mobile_code or ''} {decrypt_data(v.user.mobile_number)}",
#             "vibhag": v.vibhag.name if v.vibhag else None,
#             "bhag": v.bhag.name if v.bhag else None,
#             "yoga": v.yoga,
#             "photo": v.photo_path
#         })

#     return response

# @router.post("/approve-volunteer")
# async def approve_volunteer(
#     volunteer_id: int = Form(...),
#     team_name: str = Form(...),
#     db: AsyncSession = Depends(get_db)
# ):

#     # 🔹 GET VOLUNTEER
#     result = await db.execute(
#         select(models.Volunteer).where(models.Volunteer.id == volunteer_id)
#     )
#     volunteer = result.scalars().first()

#     if not volunteer:
#         raise HTTPException(404, "Volunteer not found")

#     # 🔹 GET TEAM
#     team_result = await db.execute(
#         select(models.Team).where(models.Team.name == team_name)
#     )
#     team = team_result.scalars().first()

#     if not team:
#         raise HTTPException(404, "Team not found")

#     # 🔹 GET TEAM MEMBER ROLE
#     role_result = await db.execute(
#         select(models.Role).where(models.Role.role_name == "Team Member")
#     )
#     role = role_result.scalars().first()

#     if not role:
#         raise HTTPException(404, "Role not found")

#     # 🔥 UPDATE
#     volunteer.approval_status = "Approved"
#     volunteer.team_id = team.id
#     volunteer.role_id = role.id   # ⭐ CRITICAL FIX

#     await db.commit()

#     return {"message": "Volunteer approved and assigned"}

# import mimetypes

# @router.get("/download-passport/{filename}")
# async def download_passport(filename: str):
#     file_path = Path("uploads/passports") / filename

#     if not file_path.exists():
#         raise HTTPException(404, "Passport file not found")

#     media_type, _ = mimetypes.guess_type(file_path)

#     return FileResponse(
#         path=file_path,
#         filename=f"Passport_{filename}",
#         media_type=media_type or "application/octet-stream"
#     )

# from fastapi.responses import FileResponse
# from pathlib import Path

# @router.get("/download-photo/{filename}")
# async def download_profile_photo(filename: str):
#     file_path = Path("uploads/photos") / filename

#     if not file_path.exists():
#         raise HTTPException(404, "Photo not found")

#     media_type, _ = mimetypes.guess_type(file_path)

#     return FileResponse(
#         path=file_path,
#         filename=f"Profile_{filename}",
#         media_type=media_type or "image/jpeg"
#     )

# @router.post("/upload-visa")
# async def upload_visa(
#     participant_id: int = Form(...),
#     visaFile: UploadFile = File(...),
#     db: AsyncSession = Depends(get_db)
# ):
    

#     # =========================
#     # 🔐 VALIDATE PDF ONLY
#     # =========================
#     if visaFile.content_type != "application/pdf":
#         raise HTTPException(400, "Only PDF files are allowed for visa")

#     # =========================
#     # 💾 SAVE FILE
#     # =========================
#     file_path = await save_file(visaFile, "uploads/visas")

#     # =========================
#     # 🔍 GET PARTICIPANT
#     # =========================
#     result = await db.execute(
#         select(models.Participant).where(models.Participant.id == participant_id)
#     )

#     participant = result.scalars().first()

#     if not participant:
#         raise HTTPException(404, "Participant not found")

#     # =========================
#     # 🔁 UPDATE / CREATE VISA
#     # =========================
#     existing = await db.execute(
#         select(models.VisaDetails)
#         .where(models.VisaDetails.participant_id == participant_id)
#     )

#     visa = existing.scalars().first()

#     if visa:
#         visa.file_path = file_path
#     else:
#         visa = models.VisaDetails(
#             participant_id=participant_id,
#             file_path=file_path
#         )
#         db.add(visa)

#     await db.commit()

#     return {"message": "Visa uploaded successfully"}

# @router.get("/download-visa/{filename}")
# async def download_visa(filename: str):
#     file_path = Path("uploads/visas") / filename

#     if not file_path.exists():
#         raise HTTPException(404, "Visa file not found")

#     return FileResponse(
#         path=file_path,
#         filename=f"Visa_{filename}",
#         media_type="application/pdf"
#     )



from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import User, Participant, Volunteer
from utils.dependencies import get_current_user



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
    badge_id = volunteer.badge_id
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



from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from database import get_db
import models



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
        .options(selectinload(models.Participant.user))
    )
    participant = result.scalars().first()

    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")

    if participant.approval_status != "Pending":
        raise HTTPException(status_code=400, detail="Already processed")

    participant.approval_status = "Approved"

    await db.commit()

    # =========================
    # EMAIL ✅
    # =========================
    user = participant.user
    email = decrypt_data(user.email)
    background_tasks.add_task(
        send_approval_email,
        email,
        user.full_name,
        "Participant"
    )


    return {"message": "Participant approved + email sent"}



@router.post("/approve/volunteer/{user_id}")
async def approve_volunteer(
    user_id: int,
    background_tasks: BackgroundTasks,
    payload: VolunteerApproveRequest,
    db: AsyncSession = Depends(get_db),
):

    # =========================
    # GET VOLUNTEER + USER
    # =========================
    result = await db.execute(
        select(models.Volunteer)
        .where(models.Volunteer.user_id == user_id)
        .options(selectinload(models.Volunteer.user))
    )
    volunteer = result.scalars().first()

    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    if volunteer.approval_status != "Pending":
        raise HTTPException(status_code=400, detail="Already processed")

    # =========================
    # GET TEAM
    # =========================
    team_result = await db.execute(
        select(models.Team).where(models.Team.name == payload.team_name)
    )
    team = team_result.scalars().first()

    if not team:
        raise HTTPException(status_code=400, detail="Invalid team")

    # =========================
    # UPDATE
    # =========================
    volunteer.team_id = team.id
    volunteer.approval_status = "Approved"

    await db.commit()

    # =========================
    # SEND EMAIL ✅
    # =========================
    user = volunteer.user
    email = decrypt_data(user.email)
    background_tasks.add_task(
            send_approval_email,
            email,
            user.full_name,
            "Volunteer"
        )
    

    return {"message": "Volunteer approved + email sent"}

@router.post("/reject/participant/{user_id}")
async def reject_participant(
    user_id: int,
    background_tasks: BackgroundTasks,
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
        reason="Application incomplete or invalid details"
    )



    return {"message": "Participant rejected + email sent"}


@router.post("/reject/volunteer/{user_id}")
async def reject_volunteer(
    user_id: int,
    background_tasks: BackgroundTasks,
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
        reason="Application did not meet current requirements"
    )


    return {"message": "Volunteer rejected + email sent"}


from sqlalchemy.orm import joinedload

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

    # preload visa data
    visa_map = {}

    visa_result = await db.execute(
        select(models.VisaDetails)
    )
    visas = visa_result.scalars().all()

    for v in visas:
        visa_map[v.participant_id] = v.visa_status

    data = []

    for p in participants:
        data.append({
            "name": p.user.full_name if p.user else None,
            "badge_id": p.badge_id,
            "profile_photo": p.photo_path,
            "pranth": p.pranth.name if p.pranth else None,
            "visa_status": visa_map.get(p.id),
            "created_at": p.created_at.date() if p.created_at else None
        })

    return data




from fastapi import Query
from sqlalchemy import func

from sqlalchemy.orm import joinedload
from sqlalchemy import select, func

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
            "badge_id": lead.badge_id,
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
            "badge": p.badge_id,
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
            "badge_id": m.badge_id,
            "photo": m.photo_path,
            "assigned_count": len(apps),
            "applications": apps
        })

    return {
    "lead": lead_data,
    "members": response
}
