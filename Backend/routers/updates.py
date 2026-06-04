from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from schemas import AnnouncementSchema, MeetSchema, AgendaSchema
from audit_utils import create_audit_log
from utils.dependencies import get_current_user
import models

from database import get_db
from models import SystemUpdates


router = APIRouter(tags=["System Updates"])

# =========================
# GET SINGLE SYSTEM ROW
# =========================

async def get_system_row(db: AsyncSession):
    try:

        result = await db.execute(
            select(SystemUpdates)
        )

        data = result.scalars().first()

        # Create first row automatically
        if not data:
            data = SystemUpdates()

            db.add(data)

            await db.commit()
            await db.refresh(data)

        return data

    except Exception as e:

        await db.rollback()

        print("GET SYSTEM ROW ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =========================
# UPDATE ANNOUNCEMENT
# =========================

@router.post("/admin/update-announcement")
async def update_announcement(
    payload: AnnouncementSchema,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        data = await get_system_row(db)

        data.announcement_title = payload.announcement_title
        data.announcement_content = payload.announcement_content

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="UPDATE",
            module="ANNOUNCEMENT",
            description="Updated announcement"
        )

        await db.commit()

        return {
            "message": "Announcement updated successfully"
        }

    except Exception as e:
        await db.rollback()

        print("UPDATE ANNOUNCEMENT ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =========================
# UPDATE MEET
# =========================

@router.post("/admin/update-meet")
async def update_meet(
    payload: MeetSchema,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        data = await get_system_row(db)

        data.google_meet_link = payload.google_meet_link
        data.meet_date = payload.meet_date
        data.meet_time = payload.meet_time

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="UPDATE",
            module="MEET",
            description="Updated Meeting details"
        )

        await db.commit()

        return {
            "message": "Meeting details updated successfully"
        }

    except Exception as e:
        await db.rollback()

        print("UPDATE MEET ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =========================
# UPDATE AGENDA
# =========================

@router.post("/admin/update-agenda")
async def update_agenda(
    payload: AgendaSchema,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        data = await get_system_row(db)

        data.agenda_title = payload.agenda_title
        data.agenda_content = payload.agenda_content

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="UPDATE",
            module="AGENDA",
            description="Updated agenda"
        )

        await db.commit()

        return {
            "message": "Agenda updated successfully"
        }

    except Exception as e:
        await db.rollback()

        print("UPDATE AGENDA ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =========================
# PARTICIPANT DASHBOARD DATA
# =========================

@router.get("/participant/updates")
async def participant_dashboard(
    db: AsyncSession = Depends(get_db)
):
    try:

        data = await get_system_row(db)

        return {
            "announcement_title": data.announcement_title,
            "announcement_content": data.announcement_content,

            "google_meet_link": data.google_meet_link,
            "meet_date": data.meet_date,
            "meet_time": data.meet_time,

            "agenda_title": data.agenda_title,
            "agenda_content": data.agenda_content,
        }

    except Exception as e:

        print("PARTICIPANT DASHBOARD ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    