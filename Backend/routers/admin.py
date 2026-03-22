from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
import models
from database import get_db
from utils.security import decrypt_data 

router = APIRouter(prefix="/admin", tags=["Admin - Volunteers"])

@router.get("/pending-volunteers")
async def get_pending_volunteers(db: AsyncSession = Depends(get_db)):
    try:
        # 1. Query the Volunteer table for "Pending" status
        # We load the 'user' relationship to get their Name/Email
        # and 'vibhag'/'bhag' to see their organization details
        result = await db.execute(
            select(models.Volunteer)
            .options(
                selectinload(models.Volunteer.user),
                selectinload(models.Volunteer.vibhag),
                selectinload(models.Volunteer.bhag)
            )
            .where(models.Volunteer.approval_status == "Pending")
        )
        
        pending_list = result.scalars().all()

        # 2. Format the response for the Frontend
        # We decrypt sensitive data like Email/Mobile for the Admin to see
        # (Assuming you have imported your decrypt_data utility)
        

        response_data = []
        for v in pending_list:
            response_data.append({
                "volunteerId": v.id,
                "fullName": v.user.full_name,
                "email": decrypt_data(v.user.email),
                "mobile": f"{v.user.mobile_code} {decrypt_data(v.user.mobile_number)}",
                "vibhag": v.vibhag.name if v.vibhag else "N/A",
                "bhag": v.bhag.name if v.bhag else "N/A",
                "yoga": v.yoga,
                "photoPath": v.photo_path,
                "appliedAt": v.id # You can add a created_at column to your model for better sorting
            })

        return response_data

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching data: {str(e)}")