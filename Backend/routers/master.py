
import logging

import models

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db

from schemas import AdminCreateRequest, AdminStatusUpdate

from utils.dependencies import require_master

from utils.security import (
    encrypt_data,
    decrypt_data,
    hash_for_search,
    hash_password
)

from routers.admin import generate_badge
from audit_utils import create_audit_log


router = APIRouter(
    prefix="/master",
    tags=["Master - Admin Management"]
)

logger = logging.getLogger(__name__)


# ==========================================
# SERIALIZE ADMIN DETAILS
# ==========================================

def serialize_admin(user):

    return {
        "id": user.id,

        "full_name": user.full_name,

        "email": (
            decrypt_data(user.email)
            if user.email else None
        ),

        "mobile_code": user.mobile_code,

        "mobile_number": (
            decrypt_data(user.mobile_number)
            if user.mobile_number else None
        ),

        "whatsapp_code": user.whatsapp_code,

        "whatsapp_number": (
            decrypt_data(user.whatsapp_number)
            if user.whatsapp_number else None
        ),

        "badge_id": user.badge_id,

        "role": "Admin",

        "is_active": not user.is_blacklisted,

        "created_at": user.created_at,

        "updated_at": user.updated_at
    }


# ==========================================
# 1. GET ALL ADMIN ACCOUNTS
# ==========================================

@router.get("/admins")
async def get_admins(

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(
        require_master
    )
):

    result = await db.execute(

        select(models.User)

        .join(
            models.Volunteer,
            models.Volunteer.user_id == models.User.id
        )

        .join(
            models.Role,
            models.Role.id == models.Volunteer.role_id
        )

        .where(
            models.Role.role_name == "Admin"
        )

        .order_by(
            models.User.created_at.desc()
        )
    )

    admins = result.scalars().unique().all()

    admin_list = [
        serialize_admin(user)
        for user in admins
    ]

    active_count = sum(
        1 for admin in admin_list
        if admin["is_active"]
    )

    return {
        "total_admins": len(admin_list),

        "active_admins": active_count,

        "inactive_admins": (
            len(admin_list) - active_count
        ),

        "admins": admin_list
    }


# ==========================================
# 2. CREATE NEW ADMIN ACCOUNT
# ==========================================

@router.post("/admins", status_code=201)
async def create_admin(

    data: AdminCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(
        require_master
    )
):

    try:

        # ==================================
        # NORMALIZE INPUTS
        # ==================================

        full_name = data.full_name.strip().upper()

        email = str(data.email).strip().lower()

        mobile_number = data.mobile_number.strip()

        whatsapp_number = data.whatsapp_number.strip()

        password = data.password

        if len(full_name) < 2:
            raise HTTPException(
                400,
                "Full name is required"
            )

        if len(password.encode("utf-8")) > 72:
            raise HTTPException(
                400,
                "Password cannot exceed 72 bytes"
            )

        # ==================================
        # GET ADMIN ROLE
        # ==================================

        result = await db.execute(

            select(models.Role).where(
                models.Role.role_name == "Admin"
            )
        )

        admin_role = result.scalars().first()

        if not admin_role:
            raise HTTPException(
                500,
                "Admin role is not configured"
            )

        # ==================================
        # HASH CONTACT DETAILS
        # ==================================

        email_hash = hash_for_search(email)

        mobile_hash = hash_for_search(
            mobile_number
        )

        whatsapp_hash = hash_for_search(
            whatsapp_number
        )

        # ==================================
        # DUPLICATE ACCOUNT CHECK
        # ==================================

        result = await db.execute(

            select(models.User).where(

                or_(

                    models.User.email_hash
                    == email_hash,

                    models.User.mobile_hash
                    == mobile_hash,

                    models.User.whatsapp_hash
                    == whatsapp_hash
                )
            )
        )

        existing_user = result.scalars().first()

        if existing_user:

            raise HTTPException(
                409,
                "Email, mobile or WhatsApp number already exists"
            )

        # ==================================
        # GENERATE ADMIN BADGE
        # ==================================

        badge_id = await generate_badge(

            db,

            entity_type="main",

            prefix="AR2026AD"
        )

        # ==================================
        # CREATE USER ACCOUNT
        # ==================================

        new_user = models.User(

            full_name=full_name,

            email=encrypt_data(email),

            email_hash=email_hash,

            mobile_code=data.mobile_code,

            mobile_number=encrypt_data(
                mobile_number
            ),

            mobile_hash=mobile_hash,

            whatsapp_code=data.whatsapp_code,

            whatsapp_number=encrypt_data(
                whatsapp_number
            ),

            whatsapp_hash=whatsapp_hash,

            password=hash_password(password),

            badge_id=badge_id,

            is_blacklisted=False
        )

        db.add(new_user)

        await db.flush()

        # ==================================
        # CREATE ADMIN VOLUNTEER RECORD
        # ==================================

        admin_volunteer = models.Volunteer(

            user_id=new_user.id,

            role_id=admin_role.id,

            team_id=None,

            approval_status="Approved",

            photo_path=None,

            vibhag_id=None,

            bhag_id=None,

            yoga=None
        )

        db.add(admin_volunteer)

        # ==================================
        # CREATE AUDIT LOG
        # ==================================

        await create_audit_log(

            db=db,

            admin_user_id=current_user.id,

            action_type="CREATE",

            module="Admin Management",

            description=(
                f"Created Admin account: "
                f"{full_name} ({badge_id})"
            )
        )

        # ==================================
        # COMMIT
        # ==================================

        await db.commit()

        return {
            "message": "Admin created successfully",

            "admin": serialize_admin(new_user)
        }

    except HTTPException:

        await db.rollback()

        raise

    except IntegrityError as exc:

        await db.rollback()

        raise HTTPException(
            409,
            "Admin account conflicts with an existing record"
        ) from exc

    except Exception as exc:

        await db.rollback()

        logger.exception(
            "Failed to create Admin account"
        )

        raise HTTPException(
            500,
            "Failed to create Admin account"
        ) from exc


# ==========================================
# 3. ACTIVATE / DEACTIVATE ADMIN
# ==========================================

@router.patch("/admins/{user_id}/status")
async def update_admin_status(

    user_id: int,

    data: AdminStatusUpdate,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(
        require_master
    )
):

    try:

        # ==================================
        # PREVENT SELF-DEACTIVATION
        # ==================================

        if current_user.id == user_id:

            raise HTTPException(
                403,
                "You cannot change your own account status"
            )

        # ==================================
        # FETCH ADMIN ACCOUNT
        # ==================================

        result = await db.execute(

            select(models.User)

            .join(
                models.Volunteer,
                models.Volunteer.user_id == models.User.id
            )

            .join(
                models.Role,
                models.Role.id == models.Volunteer.role_id
            )

            .where(

                models.User.id == user_id,

                models.Role.role_name == "Admin"
            )

            .with_for_update()
        )

        admin_user = result.scalars().first()

        if not admin_user:

            raise HTTPException(
                404,
                "Admin account not found"
            )

        # ==================================
        # CHECK CURRENT STATUS
        # ==================================

        currently_active = (
            not admin_user.is_blacklisted
        )

        if currently_active == data.is_active:

            return {

                "message": (
                    "Admin is already active"
                    if data.is_active
                    else "Admin is already inactive"
                ),

                "admin": serialize_admin(admin_user)
            }

        # ==================================
        # UPDATE ACCOUNT STATUS
        # ==================================

        admin_user.is_blacklisted = (
            not data.is_active
        )

        action = (
            "ACTIVATE"
            if data.is_active
            else "DEACTIVATE"
        )

        # ==================================
        # CREATE AUDIT LOG
        # ==================================

        await create_audit_log(

            db=db,

            admin_user_id=current_user.id,

            action_type=action,

            module="Admin Management",

            description=(
                f"{action} Admin account: "
                f"{admin_user.full_name} "
                f"({admin_user.badge_id})"
            )
        )

        # ==================================
        # COMMIT
        # ==================================

        await db.commit()

        return {

            "message": (
                "Admin activated successfully"
                if data.is_active
                else "Admin deactivated successfully"
            ),

            "admin": serialize_admin(admin_user)
        }

    except HTTPException:

        await db.rollback()

        raise

    except Exception as exc:

        await db.rollback()

        logger.exception(
            "Failed to update Admin status"
        )

        raise HTTPException(
            500,
            "Failed to update Admin status"
        ) from exc
