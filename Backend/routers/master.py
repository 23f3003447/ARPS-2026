
import logging

import models

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, or_, delete, func, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db

from schemas import AdminCreateRequest, AdminStatusUpdate, VisaRequirementUpdate

from utils.dependencies import require_master, require_admin, require_visa_requirement_manager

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

            prefix="AR2027AD"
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

# ==========================================
# VALIDATE TEAM LEAD DEMOTION
# ==========================================

async def validate_team_lead_demotion(
    db: AsyncSession,
    team_id: int,
    team_lead_id: int,
    team_name: str
):

    assigned_count = await db.scalar(
        select(func.count(models.Volunteer.id))
        .where(
            models.Volunteer.team_id == team_id,

            models.Volunteer.id != team_lead_id
        )
    )

    assigned_count = assigned_count or 0

    if assigned_count > 0:

        raise HTTPException(
            status_code=409,
            detail={
                "code": "TEAM_LEAD_HAS_VOLUNTEERS",

                "message": (
                    f"The {team_name} Team Lead cannot be "
                    f"demoted because {assigned_count} "
                    f"volunteer(s) are assigned to the team. "
                    "Remove or reassign those volunteers first."
                ),

                "assigned_count": assigned_count
            }
        )

    return True

@router.patch("/volunteers/{volunteer_id}/promote")
async def promote_volunteer(
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(require_admin)
):
    try:
        # Fetch the volunteer's assigned team
        result = await db.execute(
            select(models.Volunteer.team_id)
            .where(models.Volunteer.id == volunteer_id)
        )

        team_row = result.first()

        if not team_row:
            raise HTTPException(
                404, "Volunteer not found"
            )

        team_id = team_row[0]

        if team_id is None:
            raise HTTPException(
                400, "Assign a team before promoting"
            )

        # Lock team to prevent simultaneous promotions
        team = (
            await db.execute(
                select(models.Team)
                .where(models.Team.id == team_id)
                .with_for_update()
            )
        ).scalars().first()

        if not team:
            raise HTTPException(404, "Team not found")

        # Fetch volunteer, user and current role
        result = await db.execute(
            select(
                models.Volunteer,
                models.User,
                models.Role
            )
            .join(
                models.User,
                models.User.id == models.Volunteer.user_id
            )
            .join(
                models.Role,
                models.Role.id == models.Volunteer.role_id
            )
            .where(models.Volunteer.id == volunteer_id)
            .with_for_update(of=models.Volunteer)
        )

        row = result.first()

        if not row:
            raise HTTPException(404, "Volunteer not found")

        volunteer, user, current_role = row

        if volunteer.team_id != team_id:
            raise HTTPException(
                409,
                "Volunteer's team has changed. Please retry."
            )

        if volunteer.approval_status != "Approved":
            raise HTTPException(
                400, "Volunteer is not approved"
            )

        if user.is_blacklisted:
            raise HTTPException(
                400, "Volunteer account is blocked"
            )

        # Prevent modification of Admin or Master roles
        if current_role.role_name != "Team Member":
            raise HTTPException(
                400,
                "Only team members can be promoted"
            )

        # Fetch existing role IDs
        roles = (
            await db.execute(
                select(models.Role).where(
                    models.Role.role_name.in_([
                        "Team Lead",
                        "Team Member"
                    ])
                )
            )
        ).scalars().all()

        role_map = {
            role.role_name: role.id
            for role in roles
        }

        if not all(
            name in role_map
            for name in ["Team Lead", "Team Member"]
        ):
            raise HTTPException(
                500, "Required roles are not configured"
            )

        # Check whether the team already has a lead
        existing_leads = (
            await db.execute(
                select(models.Volunteer)
                .where(
                    models.Volunteer.team_id == team_id,
                    models.Volunteer.role_id
                    == role_map["Team Lead"]
                )
                .with_for_update()
            )
        ).scalars().all()

        # ==========================================
        # CHECK WHETHER TEAM ALREADY HAS A LEAD
        # ==========================================

        if existing_leads:

            for lead in existing_leads:

                await validate_team_lead_demotion(
                    db=db,
                    team_id=team_id,
                    team_lead_id=lead.id,
                    team_name=team.name
                )

            raise HTTPException(
                status_code=409,
                detail={
                    "code": "TEAM_LEAD_EXISTS",

                    "message": (
                        f"{team.name} already has a Team Lead. "
                        "Demote the existing Team Lead before "
                        "promoting another volunteer."
                    )
                }
            )

        # ==========================================
        # PROMOTE SELECTED VOLUNTEER
        # ==========================================

        volunteer.role_id = role_map["Team Lead"]

        # Promote selected volunteer
        volunteer.role_id = role_map["Team Lead"]

        # Record the activity
        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="PROMOTE",
            module="Volunteer Management",
            description=(
                f"Promoted {user.full_name} "
                f"({user.badge_id}) to "
                f"{team.name} Team Lead."
            )
        )

        await db.commit()

        return {
            "message": (
                f"{user.full_name} promoted to "
                f"{team.name} Team Lead successfully"
            ),
            "volunteer_id": volunteer_id,
            "role": "Team Lead",
            "team": team.name
        }

    except HTTPException:
        await db.rollback()
        raise

    except Exception:
        await db.rollback()
        logger.exception("Volunteer promotion failed")

        raise HTTPException(
            status_code=500,
            detail="Failed to promote volunteer"
        )

# ==========================================
# DEMOTE OR REPLACE TEAM LEAD
# ==========================================

@router.patch("/volunteers/{volunteer_id}/demote")
async def demote_volunteer(
    volunteer_id: int,
    replacement_id: int | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(require_admin)
):

    try:

        # ==========================================
        # FETCH CURRENT TEAM
        # ==========================================

        team_row = (
            await db.execute(
                select(models.Volunteer.team_id)
                .where(
                    models.Volunteer.id == volunteer_id
                )
            )
        ).first()

        if not team_row:

            raise HTTPException(
                404, "Volunteer not found"
            )

        team_id = team_row[0]

        if team_id is None:

            raise HTTPException(
                400, "Volunteer is not assigned to a team"
            )

        # ==========================================
        # LOCK TEAM
        # ==========================================

        team = (
            await db.execute(
                select(models.Team)
                .where(models.Team.id == team_id)
                .with_for_update()
            )
        ).scalars().first()

        if not team:

            raise HTTPException(
                404, "Team not found"
            )

        # ==========================================
        # FETCH EXISTING TEAM LEAD
        # ==========================================

        result = await db.execute(
            select(
                models.Volunteer,
                models.User,
                models.Role
            )
            .join(
                models.User,
                models.User.id
                == models.Volunteer.user_id
            )
            .join(
                models.Role,
                models.Role.id
                == models.Volunteer.role_id
            )
            .where(
                models.Volunteer.id == volunteer_id
            )
            .with_for_update(of=models.Volunteer)
            .execution_options(populate_existing=True)
        )

        row = result.first()

        if not row:

            raise HTTPException(
                404, "Team Lead not found"
            )

        old_lead, old_user, old_role = row

        if old_lead.team_id != team_id:

            raise HTTPException(
                409,
                "Volunteer team has changed. Please retry."
            )

        if old_role.role_name != "Team Lead":

            raise HTTPException(
                400,
                "Only Team Leads can be demoted"
            )

        # ==========================================
        # FETCH ROLE IDS
        # ==========================================

        roles = (
            await db.execute(
                select(models.Role)
                .where(
                    models.Role.role_name.in_([
                        "Team Lead",
                        "Team Member"
                    ])
                )
            )
        ).scalars().all()

        role_map = {
            role.role_name: role.id
            for role in roles
        }

        if not all(
            role in role_map
            for role in ["Team Lead", "Team Member"]
        ):

            raise HTTPException(
                500,
                "Required roles are not configured"
            )

        transferred_participants = 0
        transferred_accompanying = 0

        new_lead_name = None

        # ==========================================
        # DEMOTION WITHOUT REPLACEMENT
        # ==========================================

        if replacement_id is None:

            await validate_team_lead_demotion(
                db=db,
                team_id=team_id,
                team_lead_id=old_lead.id,
                team_name=team.name
            )

            old_lead.role_id = role_map["Team Member"]

        # ==========================================
        # DEMOTION WITH REPLACEMENT
        # ==========================================

        else:

            if replacement_id == volunteer_id:

                raise HTTPException(
                    400,
                    "Select another volunteer as Team Lead"
                )

            # Prevent handing applications to
            # an inactive or blocked volunteer.

            if (
                old_lead.approval_status != "Approved"
                or old_user.is_blacklisted
            ):

                raise HTTPException(
                    400,
                    "Outgoing Team Lead cannot receive assignments"
                )

            # ==========================================
            # FETCH REPLACEMENT VOLUNTEER
            # ==========================================

            replacement_result = await db.execute(
                select(
                    models.Volunteer,
                    models.User,
                    models.Role
                )
                .join(
                    models.User,
                    models.User.id
                    == models.Volunteer.user_id
                )
                .join(
                    models.Role,
                    models.Role.id
                    == models.Volunteer.role_id
                )
                .where(
                    models.Volunteer.id
                    == replacement_id
                )
                .with_for_update(of=models.Volunteer)
                .execution_options(populate_existing=True)
            )

            replacement_row = replacement_result.first()

            if not replacement_row:

                raise HTTPException(
                    404,
                    "Replacement volunteer not found"
                )

            new_lead, new_user, new_role = replacement_row

            # ==========================================
            # VALIDATE REPLACEMENT VOLUNTEER
            # ==========================================

            if new_lead.team_id != team_id:

                raise HTTPException(
                    400,
                    "Replacement must belong to the same team"
                )

            if new_role.role_name != "Team Member":

                raise HTTPException(
                    400,
                    "Replacement must be a Team Member"
                )

            if new_lead.approval_status != "Approved":

                raise HTTPException(
                    400,
                    "Replacement volunteer is not approved"
                )

            if new_user.is_blacklisted:

                raise HTTPException(
                    400,
                    "Replacement volunteer account is blocked"
                )

            # Ensure there is only one existing leader.

            existing_lead_ids = (
                await db.execute(
                    select(models.Volunteer.id)
                    .where(
                        models.Volunteer.team_id == team_id,

                        models.Volunteer.role_id
                        == role_map["Team Lead"]
                    )
                )
            ).scalars().all()

            if set(existing_lead_ids) != {old_lead.id}:

                raise HTTPException(
                    409,
                    "Team has inconsistent leadership records"
                )

            # ==========================================
            # TRANSFER PARTICIPANT ASSIGNMENTS
            # ==========================================

            if team.name == "Visa":

                participant_result = await db.execute(
                    update(models.VisaParticipantAssignment)
                    .where(
                        models.VisaParticipantAssignment.volunteer_id
                        == new_lead.id
                    )
                    .values(
                        volunteer_id=old_lead.id
                    )
                    .returning(
                        models.VisaParticipantAssignment.id
                    )
                )

                transferred_participants = len(
                    participant_result.scalars().all()
                )

                # ==========================================
                # TRANSFER ACCOMPANYING ASSIGNMENTS
                # ==========================================

                accompanying_result = await db.execute(
                    update(models.VisaAccompanyingAssignment)
                    .where(
                        models.VisaAccompanyingAssignment.volunteer_id
                        == new_lead.id
                    )
                    .values(
                        volunteer_id=old_lead.id
                    )
                    .returning(
                        models.VisaAccompanyingAssignment.id
                    )
                )

                transferred_accompanying = len(
                    accompanying_result.scalars().all()
                )

            # ==========================================
            # SWAP TEAM ROLES
            # ==========================================

            old_lead.role_id = role_map["Team Member"]

            new_lead.role_id = role_map["Team Lead"]

            new_lead_name = new_user.full_name

        # ==========================================
        # AUDIT LOG
        # ==========================================

        description = (
            f"Demoted {old_user.full_name} "
            f"from {team.name} Team Lead to Team Member."
        )

        if replacement_id is not None:

            description += (
                f" Promoted {new_lead_name} as the new Team Lead."
                f" Transferred {transferred_participants} participants"
                f" and {transferred_accompanying} accompanying people"
                f" from the new Lead to the outgoing Lead."
            )

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type=(
                "REPLACE_TEAM_LEAD"
                if replacement_id is not None
                else "DEMOTE"
            ),
            module="Volunteer Management",
            description=description
        )

        # ==========================================
        # COMMIT ALL CHANGES TOGETHER
        # ==========================================

        await db.commit()

        return {
            "message": (
                "Team Lead replaced successfully"
                if replacement_id is not None
                else "Team Lead demoted successfully"
            ),

            "demoted_volunteer_id": volunteer_id,

            "new_team_lead_id": replacement_id,

            "new_team_lead_name": new_lead_name,

            "transferred_participants":
                transferred_participants,

            "transferred_accompanying":
                transferred_accompanying,

            "team": team.name
        }

    except HTTPException:

        await db.rollback()

        raise

    except Exception:

        await db.rollback()

        logger.exception("Team Lead replacement failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to update Team Lead"
        )

@router.patch("/participants/{participant_id}/visa-requirement")
async def update_visa_requirement(
    participant_id: int,
    payload: VisaRequirementUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(require_visa_requirement_manager)
):
    try:
        # ==========================================
        # FETCH AND LOCK PARTICIPANT
        # ==========================================

        result = await db.execute(
            select(models.Participant)
            .where(models.Participant.id == participant_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        participant = result.scalars().first()

        if not participant:
            raise HTTPException(
                status_code=404,
                detail="Participant not found"
            )
        if (
    current_user.volunteer.role.role_name == "Team Lead"
    and participant.approval_status != "Approved"
):
            raise HTTPException(
        status_code=403,
        detail="Only approved participants can be managed"
    )
        old_requirement = participant.visa_required
        new_requirement = payload.visa_required

        # ==========================================
        # FETCH ACCOMPANYING PEOPLE
        # ==========================================

        result = await db.execute(
            select(models.Accompanying.id)
            .where(
                models.Accompanying.participant_id
                == participant_id
            )
        )

        accompanying_ids = result.scalars().all()

        # ==========================================
        # UPDATE VISA REQUIREMENT
        # ==========================================

        participant.visa_required = new_requirement

        if new_requirement:

            # Create participant visa record if missing
            result = await db.execute(
                select(models.VisaDetails)
                .where(
                    models.VisaDetails.participant_id
                    == participant_id
                )
            )

            visa = result.scalars().first()

            if not visa:
                db.add(
                    models.VisaDetails(
                        participant_id=participant_id,
                        visa_status="Pending"
                    )
                )

            # Create missing visa records for accompanying people
            if accompanying_ids:

                result = await db.execute(
                    select(
                        models.AccompanyingVisaDetails.accompanying_id
                    )
                    .where(
                        models.AccompanyingVisaDetails.accompanying_id.in_(
                            accompanying_ids
                        )
                    )
                )

                existing_ids = set(result.scalars().all())

                for accompanying_id in accompanying_ids:
                    if accompanying_id not in existing_ids:
                        db.add(
                            models.AccompanyingVisaDetails(
                                accompanying_id=accompanying_id,
                                visa_status="Pending"
                            )
                        )

        else:

            # Remove participant's active visa assignment
            await db.execute(
                delete(models.VisaParticipantAssignment)
                .where(
                    models.VisaParticipantAssignment.participant_id
                    == participant_id
                )
            )

            # Remove accompanying people's active assignments
            if accompanying_ids:
                await db.execute(
                    delete(models.VisaAccompanyingAssignment)
                    .where(
                        models.VisaAccompanyingAssignment.accompanying_id.in_(
                            accompanying_ids
                        )
                    )
                )

        # ==========================================
        # AUDIT LOG
        # ==========================================

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="UPDATE",
            module="Visa Requirement",
            description=(
                f"Participant ID: {participant_id}. "
                f"Visa requirement changed from "
                f"{old_requirement} to {new_requirement}. "
                f"Accompanying people affected: "
                f"{len(accompanying_ids)}"
            )
        )

        await db.commit()

        return {
            "message": "Visa requirement updated successfully",
            "participant_id": participant_id,
            "visa_required": new_requirement
        }

    except HTTPException:
        await db.rollback()
        raise

    except Exception:
        await db.rollback()
        logger.exception("Failed to update visa requirement")

        raise HTTPException(
            status_code=500,
            detail="Failed to update visa requirement"
        )