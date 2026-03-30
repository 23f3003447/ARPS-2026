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