import os

import models

from utils.dependencies import get_current_user
from utils.jwt import create_reset_token, verify_token, create_access_token
from utils.security import decrypt_data, hash_for_search, hash_password, verify_password
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from email_utils import send_recovery_email
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response
from schemas import ForgotPasswordRequest, LoginRequest, LoginResponse, ResetPasswordRequest
from database import get_db
from pydantic import EmailStr, TypeAdapter
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/login")
async def login_user(
    payload: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔐 FIND USER
        # =========================
        email_hash = hash_for_search(payload.email)

        result = await db.execute(
            select(models.User).where(models.User.email_hash == email_hash)
        )
        user = result.scalars().first()

        if not user:
            raise HTTPException(401, "Invalid email or password")

        if not verify_password(payload.password, user.password):
            raise HTTPException(401, "Invalid email or password")

        if user.is_blacklisted:
            raise HTTPException(403, "Your account has been blocked")

        user_id = user.id

        # =========================
        # 🔍 PARTICIPANT CHECK
        # =========================
        participant = (await db.execute(
            select(models.Participant).where(
                models.Participant.user_id == user_id,
                models.Participant.approval_status == "Approved"
            )
        )).scalars().first()

        # =========================
        # 🔍 VOLUNTEER CHECK
        # =========================
        volunteer = (await db.execute(
            select(models.Volunteer)
            .options(
                selectinload(models.Volunteer.role),
                selectinload(models.Volunteer.team)
            )
            .where(
                models.Volunteer.user_id == user_id,
                models.Volunteer.approval_status == "Approved"
            )
        )).scalars().first()

        # =========================
        # 🎭 ROLE LOGIC
        # =========================
        roles = []
        team = None

        # 🔹 PARTICIPANT
        if participant:
            roles.append("participant")

        # 🔹 VOLUNTEER
        if volunteer:
            v_role = volunteer.role.role_name if volunteer.role else None

            if v_role in ["Master", "Admin"]:
                roles.append(v_role)
                team = None

            elif v_role == "Team Lead":
                roles.append("Team Lead")
                team = volunteer.team.name if volunteer.team else None

            elif v_role == "Team Member":
                roles.append("Team Member")
                team = volunteer.team.name if volunteer.team else None

        # 🚫 NO ROLE
        if not roles:
            raise HTTPException(403, "Your account is pending admin approval")

        # =========================
        # 🔥 FINAL ROLE OUTPUT
        # =========================
        if len(roles) == 1:
            role_output = roles[0]

            # Admin & participant → no team
            if role_output in ["Master", "Admin", "participant"]:
                team = None

        else:
            role_output = roles  # ARRAY

        # =========================
        # 🎟️ TOKEN
        # =========================
        token_data = {
            "sub": str(user.id),
            "role": role_output,
            "team": team
        }

        access_token = create_access_token(token_data)

        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            max_age=3600,
            samesite="lax",
            secure=False
        )

        # =========================
        # ✅ RESPONSE
        # =========================
        return {
            "message": "Login successful",
            "userId": user.id,
            "name": user.full_name,
            "role": role_output,
            "team": team
        }

    except HTTPException as e:
        raise e

    except Exception as e:
        raise HTTPException(500, str(e))

@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    # =========================
    # ✅ EMAIL VALIDATION
    # =========================
    try:
        TypeAdapter(EmailStr).validate_python(payload.email)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid email format")

    # normalize email
    email = payload.email.strip().lower()

    # =========================
    # 🔐 HASH LOOKUP
    # =========================
    email_hash = hash_for_search(email)

    result = await db.execute(
        select(models.User).where(models.User.email_hash == email_hash)
    )
    user = result.scalars().first()

    # =========================
    # 🛑 GENERIC RESPONSE (SECURITY)
    # =========================
    if not user:
        return {"message": "If the email exists, a reset link has been sent"}

    # =========================
    # 🔐 CREATE TOKEN
    # =========================
    token = create_reset_token(email)
    reset_url = os.getenv("FRONTEND_URL")
    reset_link = f"{reset_url}/reset-password?token={token}"

    # =========================
    # 🔓 DECRYPT EMAIL
    # =========================
    email_to = decrypt_data(user.email)

    # =========================
    # 📧 SEND EMAIL (SAFE)
    # =========================
    try:
        background_tasks.add_task(
            send_recovery_email,
            email_to=email_to,
            full_name=user.full_name,
            reset_link=reset_link
        )
    except Exception as e:
        print("Email queue error:", e)

    return {"message": "If the email exists, a reset link has been sent"}

@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db)
):
    try:
        # =========================
        # 🔐 VERIFY TOKEN
        # =========================
        payload_data = verify_token(payload.token)

        if not payload_data or payload_data.get("type") != "reset":
            raise HTTPException(status_code=400, detail="Invalid or expired token")

        email = payload_data.get("sub")

        if not email:
            raise HTTPException(status_code=400, detail="Invalid token data")

        # =========================
        # ✅ VALIDATE EMAIL
        # =========================
        try:
            TypeAdapter(EmailStr).validate_python(email)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid email in token")

        # =========================
        # 🔍 FIND USER
        # =========================
        email_hash = hash_for_search(email)

        result = await db.execute(
            select(models.User).where(models.User.email_hash == email_hash)
        )
        user = result.scalars().first()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # =========================
        # 🔐 PASSWORD VALIDATION
        # =========================
        if len(payload.new_password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

        # OPTIONAL: stronger validation
        # if not re.match(r"^(?=.*[A-Za-z])(?=.*\d).{6,}$", payload.new_password):
        #     raise HTTPException(400, "Password must contain letters and numbers")

        # =========================
        # 🔐 HASH & UPDATE PASSWORD
        # =========================
        user.password = hash_password(payload.new_password)

        await db.commit()

        return {"message": "Password reset successful"}

    except HTTPException as e:
        raise e

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/me")
async def get_me(
    user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        user_id = user.id

        # =========================
        # 🔍 PARTICIPANT CHECK
        # =========================
        participant = (await db.execute(
            select(models.Participant).where(
                models.Participant.user_id == user_id,
                models.Participant.approval_status == "Approved"
            )
        )).scalars().first()

        # =========================
        # 🔍 VOLUNTEER CHECK
        # =========================
        volunteer = (await db.execute(
            select(models.Volunteer)
            .options(
                selectinload(models.Volunteer.role),
                selectinload(models.Volunteer.team)
            )
            .where(
                models.Volunteer.user_id == user_id,
                models.Volunteer.approval_status == "Approved"
            )
        )).scalars().first()

        # =========================
        # 🎭 ROLE LOGIC
        # =========================
        roles = []
        team = None

        # 🔹 PARTICIPANT
        if participant:
            roles.append("participant")

        # 🔹 VOLUNTEER
        if volunteer:
            v_role = volunteer.role.role_name if volunteer.role else None

            if v_role in ["Master", "Admin"]:
                roles.append(v_role)
                team = None

            elif v_role == "Team Lead":
                roles.append("Team Lead")
                team = volunteer.team.name if volunteer.team else None

            elif v_role == "Team Member":
                roles.append("Team Member")
                team = volunteer.team.name if volunteer.team else None

        # 🚫 NO ROLE
        if not roles:
            raise HTTPException(
                status_code=403,
                detail={"message": "Your account is pending admin approval"}
            )

        # =========================
        # 🔥 FINAL ROLE OUTPUT
        # =========================
        if len(roles) == 1:
            role_output = roles[0]

            # team null for participant/admin
            if role_output in ["participant", "Admin", "Master"]:
                team = None

        else:
            role_output = roles

        # =========================
        # ✅ RESPONSE
        # =========================
        return {
            "userId": user.id,
            "name": user.full_name,
            "role": role_output,
            "team": team
        }

    except Exception as e:
        raise HTTPException(500, str(e))

@router.post("/logout")
async def logout_user(response: Response):
    # remove cookie
    response.delete_cookie(
        key="access_token"
    )

    return {
        "message": "Logged out successfully"
    }
