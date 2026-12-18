import models

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import  func ,select
from utils.dependencies import get_current_user
from collections import defaultdict
from typing import Optional
from database import get_db
from utils.visa_files import (
    require_visa_team_member,
    visa_file_response,
    save_visa_document
)

router = APIRouter(prefix="/visa-member", tags=["Visa Team Member"], dependencies=[Depends(require_visa_team_member)])

@router.get("/profile")
async def profile(
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not user_data or not user_data.volunteer:
        raise HTTPException(status_code=403, detail="Access denied")

    v = user_data.volunteer
    my_id = v.id

    # =========================
    # TOTAL APPLICATIONS
    # =========================
    p_total = await db.scalar(
        select(func.count())
        .select_from(models.VisaParticipantAssignment)
        .where(models.VisaParticipantAssignment.volunteer_id == my_id)
    ) or 0

    a_total = await db.scalar(
        select(func.count())
        .select_from(models.VisaAccompanyingAssignment)
        .where(models.VisaAccompanyingAssignment.volunteer_id == my_id)
    ) or 0

    total = p_total + a_total

    # =========================
    # COMPLETED (APPROVED)
    # =========================
    completed_p = await db.scalar(
        select(func.count())
        .select_from(models.VisaParticipantAssignment)
        .join(
            models.VisaDetails,
            models.VisaDetails.participant_id ==
            models.VisaParticipantAssignment.participant_id
        )
        .where(
            models.VisaParticipantAssignment.volunteer_id == my_id,
            models.VisaDetails.visa_status == "Approved"
        )
    ) or 0

    completed_a = await db.scalar(
        select(func.count())
        .select_from(models.VisaAccompanyingAssignment)
        .join(
            models.AccompanyingVisaDetails,
            models.AccompanyingVisaDetails.accompanying_id ==
            models.VisaAccompanyingAssignment.accompanying_id
        )
        .where(
            models.VisaAccompanyingAssignment.volunteer_id == my_id,
            models.AccompanyingVisaDetails.visa_status == "Approved"
        )
    ) or 0

    completed = completed_p + completed_a

    # =========================
    # PENDING
    # =========================
    pending = total - completed

    # =========================
    # RESPONSE
    # =========================
    return {
        "full_name": user_data.full_name,
        "badge_id": user_data.badge_id,
        "photo": v.photo_path,
        "total_applications": total,
        "completed": completed,
        "pending": pending
    }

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

    my_id = user_data.volunteer.id
    team_id = user_data.volunteer.team_id

    # =========================
    # GET TEAM LEAD
    # =========================
    lead_result = await db.execute(
        select(models.Volunteer)
        .join(models.Role)
        .options(selectinload(models.Volunteer.user))
        .where(
            models.Volunteer.team_id == team_id,
            models.Role.role_name == "Team Lead"
        )
    )

    lead = lead_result.scalars().first()

    lead_data = None
    if lead:
        lead_data = {
            "member_id": lead.id,
            "full_name": lead.user.full_name,
            "badge_id": lead.user.badge_id,
            "photo": lead.photo_path
        }

    # =========================
    # GET TEAM MEMBERS ONLY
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
    # FETCH PARTICIPANT ASSIGNMENTS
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
    # FETCH ACCOMPANYING ASSIGNMENTS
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
    # GROUP BY VOLUNTEER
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
            "visa_status": p.visa.visa_status if p.visa else "Pending",
            "can_edit": a.volunteer_id == my_id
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
            "can_edit": a.volunteer_id == my_id
        })

    # =========================
    # FINAL MEMBER RESPONSE
    # =========================
    # response = []

    # for m in members:
    #     apps = grouped.get(m.id, [])

    #     response.append({
    #         "member_id": m.id,
    #         "full_name": m.user.full_name,
    #         "badge_id": m.user.badge_id,
    #         "photo": m.photo_path,
    #         "is_self": m.id == my_id,
    #         "assigned_count": len(apps),
    #         "applications": apps
    #     })

    # 🔥 SELF ON TOP
    # response.sort(key=lambda x: not x["is_self"])
    my_apps = grouped.get(my_id, [])

    response = {
        "member_id": user_data.volunteer.id,
        "full_name": user_data.volunteer.user.full_name,
        "badge_id": user_data.volunteer.user.badge_id,
        "photo": user_data.volunteer.photo_path,
        "assigned_count": len(my_apps),
        "applications": my_apps
}

    # =========================
    # FINAL RETURN
    # =========================
    return {
        "lead": lead_data,
        "members": response
    }


@router.post("/upload-visa")
async def upload_visa(

    type: str = Form(...),

    id: int = Form(...),

    visaFile: UploadFile = File(...),

    user_data: models.User = Depends(
        require_visa_team_member
    ),

    db: AsyncSession = Depends(get_db)
):

    return await save_visa_document(

        db=db,

        user=user_data,

        application_type=type,

        application_id=id,

        visa_file=visaFile
    )

    my_id = user_data.volunteer.id

    # 🔒 CHECK ASSIGNMENT
    if type == "participant":
        result = await db.execute(
            select(models.VisaParticipantAssignment).where(
                models.VisaParticipantAssignment.participant_id == id,
                models.VisaParticipantAssignment.volunteer_id == my_id
            )
        )
    else:
        result = await db.execute(
            select(models.VisaAccompanyingAssignment).where(
                models.VisaAccompanyingAssignment.accompanying_id == id,
                models.VisaAccompanyingAssignment.volunteer_id == my_id
            )
        )

    if not result.scalars().first():
        raise HTTPException(403, "Not allowed")

    # ✅ FILE VALIDATION
    await validate_file(visaFile)

    file_path = await save_file(visaFile, type, "visas")

    # ✅ SAME LOGIC AS TEAM LEAD
    if type == "participant":
        visa = await db.scalar(
            select(models.VisaDetails).where(models.VisaDetails.participant_id == id)
        )

        if visa:
            visa.file_path = file_path
            visa.visa_status = "Approved"
        else:
            db.add(models.VisaDetails(
                participant_id=id,
                file_path=file_path,
                visa_status="Approved"
            ))

    else:
        visa = await db.scalar(
            select(models.AccompanyingVisaDetails).where(
                models.AccompanyingVisaDetails.accompanying_id == id
            )
        )

        if visa:
            visa.file_path = file_path
            visa.visa_status = "Approved"
        else:
            db.add(models.AccompanyingVisaDetails(
                accompanying_id=id,
                file_path=file_path,
                visa_status="Approved"
            ))

    await db.commit()

    return {"message": "Uploaded"}

@router.post("/update-meta")
async def update_meta(
    type: str = Form(...),
    id: int = Form(...),
    agency: Optional[str] = Form(None),
    locality: Optional[str] = Form(None),
    user_data: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    my_id = user_data.volunteer.id

    # 🔒 CHECK ASSIGNMENT
    if type == "participant":
        assignment = await db.scalar(
            select(models.VisaParticipantAssignment).where(
                models.VisaParticipantAssignment.participant_id == id,
                models.VisaParticipantAssignment.volunteer_id == my_id
            )
        )
    else:
        assignment = await db.scalar(
            select(models.VisaAccompanyingAssignment).where(
                models.VisaAccompanyingAssignment.accompanying_id == id,
                models.VisaAccompanyingAssignment.volunteer_id == my_id
            )
        )

    if not assignment:
        raise HTTPException(403, "Not allowed")

    # ✅ UPDATE SAME AS TEAM LEAD
    if type == "participant":
        visa = await db.scalar(
            select(models.VisaDetails).where(models.VisaDetails.participant_id == id)
        )
        if not visa:
            visa = models.VisaDetails(participant_id=id)
            db.add(visa)

    else:
        visa = await db.scalar(
            select(models.AccompanyingVisaDetails).where(
                models.AccompanyingVisaDetails.accompanying_id == id
            )
        )
        if not visa:
            visa = models.AccompanyingVisaDetails(accompanying_id=id)
            db.add(visa)

    if agency:
        visa.agency = agency
    if locality:
        visa.locality = locality

    await db.commit()

    return {"message": "Updated"}


@router.get("/file/preview")
async def preview_file(

    path: str = Query(...),

    user_data: models.User = Depends(
        require_visa_team_member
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
        require_visa_team_member
    ),

    db: AsyncSession = Depends(get_db)
):

    return await visa_file_response(

        path=path,

        user=user_data,

        db=db,

        download=True
    )
