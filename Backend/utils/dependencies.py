# utils/dependencies.py

from sqlalchemy import select

from fastapi import Depends, Request, HTTPException
from database import get_db
from utils.jwt import verify_token
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
import models


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # 🍪 GET TOKEN FROM COOKIE
    # =========================
    token = request.cookies.get("access_token")

    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # =========================
    # 🔐 VERIFY TOKEN
    # =========================
    payload = verify_token(token)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    # =========================
    # 🔍 FETCH USER FROM DB
    # =========================
    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.participant),
            selectinload(models.User.volunteer).selectinload(models.Volunteer.role),
            selectinload(models.User.volunteer).selectinload(models.Volunteer.team)
        )
        .where(models.User.id == int(user_id))
    )

    user = result.scalars().first()

    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    # =========================
    # 🔴 BLACKLIST CHECK
    # =========================
    if user.is_blacklisted:
        raise HTTPException(
            status_code=403,
            detail={"message": "Your account has been blocked"}
        )

    # =========================
    # 🟡 APPROVAL CHECKS
    # =========================
    if user.volunteer and user.volunteer.approval_status != "Approved":
        raise HTTPException(
            status_code=403,
            detail={"message": "Your volunteer account is pending admin approval"}
        )

    if user.participant and user.participant.approval_status != "Approved":
        raise HTTPException(
            status_code=403,
            detail={"message": "Your participant account is pending admin approval"}
        )

    # ✅ RETURN USER OBJECT
    return user

async def require_master(
    current_user: models.User = Depends(get_current_user)
):
    volunteer = current_user.volunteer

    if (
        not volunteer
        or not volunteer.role
        or volunteer.role.role_name != "Master"
        or volunteer.approval_status != "Approved"
        or volunteer.team_id is not None
    ):
        raise HTTPException(
            status_code=403,
            detail="Master access required"
        )

    return current_user

async def require_admin(
    current_user: models.User = Depends(get_current_user)
):
    volunteer = current_user.volunteer

    if (
        not volunteer
        or not volunteer.role
        or volunteer.role.role_name not in ["Master", "Admin"]
        or volunteer.approval_status != "Approved"
        or volunteer.team_id is not None
    ):
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return current_user
async def require_visa_requirement_manager(
    current_user: models.User = Depends(get_current_user)
):
    volunteer = current_user.volunteer

    if (
        not volunteer
        or not volunteer.role
        or volunteer.approval_status != "Approved"
    ):
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    role_name = volunteer.role.role_name

    # Allow Master and Admin

    if (
        role_name in ["Master", "Admin"]
        and volunteer.team_id is None
    ):
        return current_user

    # Allow Visa Team Lead

    if (
        role_name == "Team Lead"
        and volunteer.team
        and volunteer.team.name == "Visa"
    ):
        return current_user

    raise HTTPException(
        status_code=403,
        detail=(
            "Only Master, Admin or Visa Team Lead "
            "can change visa requirements"
        )
    )

async def protect_privileged_user(
    user_id: int,
    db: AsyncSession
):
    result = await db.execute(
        select(models.Role.role_name)
        .join(
            models.Volunteer,
            models.Volunteer.role_id == models.Role.id
        )
        .where(
            models.Volunteer.user_id == user_id,
            models.Role.role_name.in_(["Master", "Admin"])
        )
    )

    privileged_role = result.scalars().first()

    if privileged_role:
        raise HTTPException(
            status_code=403,
            detail=(
                "Privileged accounts must be managed "
                "through Master Admin Management"
            )
        )
