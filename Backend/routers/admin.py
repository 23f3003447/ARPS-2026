from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
import models
from database import get_db
from utils.security import decrypt_data 
from utils.dependencies import get_current_user
from fastapi import UploadFile, File, Form, HTTPException, Depends

router = APIRouter(prefix="/admin", tags=["Admin - Volunteers"])

# @router.get("/pending-volunteers")
# async def get_pending_volunteers(db: AsyncSession = Depends(get_db)):
#     try:
#         # 1. Query the Volunteer table for "Pending" status
#         # We load the 'user' relationship to get their Name/Email
#         # and 'vibhag'/'bhag' to see their organization details
#         result = await db.execute(
#             select(models.Volunteer)
#             .options(
#                 selectinload(models.Volunteer.user),
#                 selectinload(models.Volunteer.vibhag),
#                 selectinload(models.Volunteer.bhag)
#             )
#             .where(models.Volunteer.approval_status == "Pending")
#         )
        
#         pending_list = result.scalars().all()

#         # 2. Format the response for the Frontend
#         # We decrypt sensitive data like Email/Mobile for the Admin to see
#         # (Assuming you have imported your decrypt_data utility)
        

#         response_data = []
#         for v in pending_list:
#             response_data.append({
#                 "volunteerId": v.id,
#                 "fullName": v.user.full_name,
#                 "email": decrypt_data(v.user.email),
#                 "mobile": f"{v.user.mobile_code} {decrypt_data(v.user.mobile_number)}",
#                 "vibhag": v.vibhag.name if v.vibhag else "N/A",
#                 "bhag": v.bhag.name if v.bhag else "N/A",
#                 "yoga": v.yoga,
#                 "photoPath": v.photo_path,
#                 "appliedAt": v.id # You can add a created_at column to your model for better sorting
#             })

#         return response_data

#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Error fetching data: {str(e)}")
    
@router.get("/dashboard/participants")
async def get_participants(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(models.Participant)
        .options(
            selectinload(models.Participant.user),
            selectinload(models.Participant.country),
            selectinload(models.Participant.pranth),
            selectinload(models.Participant.visa)
        )
    )

    participants = result.scalars().all()

    data = []

    for p in participants:
        # VISA LOGIC
        if not p.visa_required:
            visa_status = "---"
        elif not p.visa:
            visa_status = "Pending"
        else:
            visa_status = "Approved"

        data.append({
            "badge_id": p.badge_id,
            "photo": p.photo_path,
            "full_name": p.user.full_name,
            "pranth": p.pranth.name if p.pranth else None,
            "country": p.country.name if p.country else None,
            "visa_status": visa_status
        })

    return data

@router.get("/teams")
async def get_teams():
    return [
        {"name": "Visa"},
        {"name": "Travel"},
        {"name": "Accommodation"}
    ]

@router.get("/teams/visa")
async def visa_team_dashboard(db: AsyncSession = Depends(get_db)):
    # TEAM LEAD
    lead_result = await db.execute(
        select(models.Volunteer)
        .join(models.User, models.Volunteer.user_id == models.User.id)
        .join(models.Role, models.Volunteer.role_id == models.Role.id)
        .join(models.Team, models.Volunteer.team_id == models.Team.id)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.vibhag),
            selectinload(models.Volunteer.bhag),
            selectinload(models.Volunteer.role),
            selectinload(models.Volunteer.team)
        )
        .where(
            models.Role.role_name == "Team Lead",
            models.Team.name == "Visa"
        )
    )

    lead = lead_result.scalars().first()

    # TEAM MEMBERS
    members_result = await db.execute(
        select(models.Volunteer)
        .join(models.User, models.Volunteer.user_id == models.User.id)
        .join(models.Role, models.Volunteer.role_id == models.Role.id)
        .join(models.Team, models.Volunteer.team_id == models.Team.id)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.vibhag),
            selectinload(models.Volunteer.bhag),
            selectinload(models.Volunteer.role),
            selectinload(models.Volunteer.team)
        )
        .where(
            models.Role.role_name == "Team Member",
            models.Team.name == "Visa"
        )
    )

    members = members_result.scalars().all()

    return {
        "lead": {
            "badge_id": lead.badge_id,
            "name": lead.user.full_name,
            "photo": lead.photo_path,
            "vibhag": lead.vibhag.name if lead.vibhag else None,
            "bhag": lead.bhag.name if lead.bhag else None,
            "yoga": lead.yoga
        } if lead else None,

        "members": [
            {
                "id": m.id,
                "badge_id": m.badge_id,
                "name": m.user.full_name,
                "photo": m.photo_path,
                "vibhag": m.vibhag.name if m.vibhag else None,
                "bhag": m.bhag.name if m.bhag else None,
                "yoga": m.yoga
            }
            for m in members
        ]
    }

@router.get("/teams/visa/member/{member_id}")
async def get_member_participants(member_id: int, db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.VisaRequiredParticipants)
        .options(
            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.user),

            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.passport),

            selectinload(models.VisaRequiredParticipants.participant)
            .selectinload(models.Participant.visa),
        )
        .where(models.VisaRequiredParticipants.volunteer_id == member_id)
    )

    assignments = result.scalars().all()

    data = []

    for a in assignments:
        p = a.participant

        data.append({
            "participant_id": p.id,
            "badge_id": p.badge_id,
            "name": p.user.full_name,
            "photo": p.photo_path,
            "passport_file": p.passport.file_path if p.passport else None,
            "visa_file": p.visa.file_path if p.visa else None
        })

    return data

@router.get("/pending-volunteers")
async def get_pending_volunteers(db: AsyncSession = Depends(get_db)):

    result = await db.execute(
        select(models.Volunteer)
        .options(
            selectinload(models.Volunteer.user),
            selectinload(models.Volunteer.vibhag),
            selectinload(models.Volunteer.bhag)
        )
        .where(models.Volunteer.approval_status == "Pending")
    )

    volunteers = result.scalars().all()

    response = []

    for v in volunteers:
        response.append({
            "volunteerId": v.id,
            "fullName": v.user.full_name,
            "email": decrypt_data(v.user.email),
            "mobile": f"{v.user.mobile_code or ''} {decrypt_data(v.user.mobile_number)}",
            "vibhag": v.vibhag.name if v.vibhag else None,
            "bhag": v.bhag.name if v.bhag else None,
            "yoga": v.yoga,
            "photo": v.photo_path
        })

    return response

@router.post("/approve-volunteer")
async def approve_volunteer(
    volunteer_id: int = Form(...),
    team_name: str = Form(...),
    db: AsyncSession = Depends(get_db)
):

    # 🔹 GET VOLUNTEER
    result = await db.execute(
        select(models.Volunteer).where(models.Volunteer.id == volunteer_id)
    )
    volunteer = result.scalars().first()

    if not volunteer:
        raise HTTPException(404, "Volunteer not found")

    # 🔹 GET TEAM
    team_result = await db.execute(
        select(models.Team).where(models.Team.name == team_name)
    )
    team = team_result.scalars().first()

    if not team:
        raise HTTPException(404, "Team not found")

    # 🔹 GET TEAM MEMBER ROLE
    role_result = await db.execute(
        select(models.Role).where(models.Role.role_name == "Team Member")
    )
    role = role_result.scalars().first()

    if not role:
        raise HTTPException(404, "Role not found")

    # 🔥 UPDATE
    volunteer.approval_status = "Approved"
    volunteer.team_id = team.id
    volunteer.role_id = role.id   # ⭐ CRITICAL FIX

    await db.commit()

    return {"message": "Volunteer approved and assigned"}

import mimetypes

@router.get("/download-passport/{filename}")
async def download_passport(filename: str):
    file_path = Path("uploads/passports") / filename

    if not file_path.exists():
        raise HTTPException(404, "Passport file not found")

    media_type, _ = mimetypes.guess_type(file_path)

    return FileResponse(
        path=file_path,
        filename=f"Passport_{filename}",
        media_type=media_type or "application/octet-stream"
    )

from fastapi.responses import FileResponse
from pathlib import Path

@router.get("/download-photo/{filename}")
async def download_profile_photo(filename: str):
    file_path = Path("uploads/photos") / filename

    if not file_path.exists():
        raise HTTPException(404, "Photo not found")

    media_type, _ = mimetypes.guess_type(file_path)

    return FileResponse(
        path=file_path,
        filename=f"Profile_{filename}",
        media_type=media_type or "image/jpeg"
    )

@router.post("/upload-visa")
async def upload_visa(
    participant_id: int = Form(...),
    visaFile: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    from routers.participant import save_file

    # =========================
    # 🔐 VALIDATE PDF ONLY
    # =========================
    if visaFile.content_type != "application/pdf":
        raise HTTPException(400, "Only PDF files are allowed for visa")

    # =========================
    # 💾 SAVE FILE
    # =========================
    file_path = await save_file(visaFile, "uploads/visas")

    # =========================
    # 🔍 GET PARTICIPANT
    # =========================
    result = await db.execute(
        select(models.Participant).where(models.Participant.id == participant_id)
    )

    participant = result.scalars().first()

    if not participant:
        raise HTTPException(404, "Participant not found")

    # =========================
    # 🔁 UPDATE / CREATE VISA
    # =========================
    existing = await db.execute(
        select(models.VisaDetails)
        .where(models.VisaDetails.participant_id == participant_id)
    )

    visa = existing.scalars().first()

    if visa:
        visa.file_path = file_path
    else:
        visa = models.VisaDetails(
            participant_id=participant_id,
            file_path=file_path
        )
        db.add(visa)

    await db.commit()

    return {"message": "Visa uploaded successfully"}

@router.get("/download-visa/{filename}")
async def download_visa(filename: str):
    file_path = Path("uploads/visas") / filename

    if not file_path.exists():
        raise HTTPException(404, "Visa file not found")

    return FileResponse(
        path=file_path,
        filename=f"Visa_{filename}",
        media_type="application/pdf"
    )

@router.get("/profile")
async def admin_profile(
    user_data: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    user_id = int(user_data.get("sub"))

    result = await db.execute(
        select(models.User)
        .options(selectinload(models.User.volunteer))
        .where(models.User.id == user_id)
    )

    user = result.scalars().first()

    return {
        "full_name": user.full_name,
        "badge_id": user.volunteer.badge_id if user.volunteer else None,
        "photo": user.volunteer.photo_path if user.volunteer else None
    }