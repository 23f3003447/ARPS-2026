
import models
import schemas

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from utils.dependencies import require_master
from audit_utils import create_audit_log


# ==========================================
# ROUTERS
# ==========================================

router = APIRouter(
    prefix="/master",
    tags=["Master - Master Data Management"],
    dependencies=[Depends(require_master)]
)

public_router = APIRouter(
    prefix="/master-data",
    tags=["Registration Master Data"]
)


# ==========================================
# RESOURCE CONFIGURATION
# ==========================================

RESOURCES = {

    "countries": {
        "model": models.Country,
        "label": "Country",
        "name_field": "name",
        "fields": ["name"]
    },

    "pranths": {
        "model": models.Pranth,
        "label": "Pranth",
        "name_field": "name",
        "fields": ["name", "country_id"]
    },

    "vibhags": {
        "model": models.Vibhag,
        "label": "Vibhag",
        "name_field": "name",
        "fields": ["name"]
    },

    "bhags": {
        "model": models.Bhag,
        "label": "Bhag",
        "name_field": "name",
        "fields": ["name", "vibhag_id"]
    },

    "country-codes": {
        "model": models.CountryCode,
        "label": "Country Code",
        "name_field": "country_name",
        "fields": [
            "country_name",
            "dial_code"
        ]
    },

    
"categories": {

    "model": models.ParticipantCategory,

    "label": "Participant Category",

    "name_field": "name",

    "fields": [
        "name",
        "badge_code",
        "requires_region"
    ]
}

}


# Categories currently supported by
# the existing badge generation system.

RESERVED_BADGE_CODES = {
    "MA",  # Master
    "AD",  # Admin
    "VT",  # Volunteer
    "AC"   # Accompanying
}


# ==========================================
# GET RESOURCE CONFIGURATION
# ==========================================

def get_resource(resource):

    config = RESOURCES.get(resource)

    if not config:
        raise HTTPException(
            status_code=404,
            detail="Invalid master data resource"
        )

    return config


# ==========================================
# SERIALIZE MASTER DATA
# ==========================================

def serialize_record(resource, record):

    config = get_resource(resource)

    result = {
        "id": record.id,
        "is_active": record.is_active
    }

    for field in config["fields"]:

        result[field] = getattr(record, field)

    return result


# ==========================================
# PROTECT SYSTEM RECORDS
# ==========================================

def is_system_record(resource, record):

    return (
        resource in ["countries", "pranths"]
        and record.name.strip().upper() == "NA"
    )


def protect_system_record(resource, record):

    if is_system_record(resource, record):

        raise HTTPException(
            status_code=403,
            detail="The NA system record cannot be modified"
        )


# ==========================================
# GET RECORD BY ID
# ==========================================

async def get_record(db, resource, record_id):

    config = get_resource(resource)

    record = await db.get(
        config["model"],
        record_id
    )

    if not record:

        raise HTTPException(
            status_code=404,
            detail=f'{config["label"]} not found'
        )

    return record


# ==========================================
# GET REGISTRATION SETTINGS
# ==========================================

async def get_settings(db, lock=False):

    query = select(
        models.RegistrationSettings
    ).where(
        models.RegistrationSettings.id == 1
    )

    if lock:
        query = query.with_for_update()

    result = await db.execute(query)

    settings = result.scalars().first()

    if not settings:

        raise HTTPException(
            status_code=503,
            detail="Registration settings are not initialized"
        )

    return settings


# ==========================================
# DUPLICATE NAME VALIDATION
# ==========================================

async def check_duplicate(
    db,
    resource,
    name,
    exclude_id=None
):

    config = get_resource(resource)

    model = config["model"]

    name_column = getattr(
        model,
        config["name_field"]
    )

    query = select(model).where(

        func.lower(name_column)
        == name.strip().lower()
    )

    if exclude_id is not None:

        query = query.where(
            model.id != exclude_id
        )

    result = await db.execute(query)

    existing = result.scalars().first()

    if existing:

        if not existing.is_active:

            raise HTTPException(
                status_code=409,
                detail=(
                    f'{config["label"]} already exists '
                    "but is inactive. Restore it instead."
                )
            )

        raise HTTPException(
            status_code=409,
            detail=f'{config["label"]} already exists'
        )


# ==========================================
# VALIDATE PARENT COUNTRY
# ==========================================

async def validate_country(db, country_id):

    country = await get_record(
        db,
        "countries",
        country_id
    )

    if not country.is_active:

        raise HTTPException(
            400,
            "Selected country is inactive"
        )

    if country.name.strip().upper() == "NA":

        raise HTTPException(
            400,
            "NA cannot be selected as a parent country"
        )

    return country


# ==========================================
# VALIDATE PARENT VIBHAG
# ==========================================

async def validate_vibhag(db, vibhag_id):

    vibhag = await get_record(
        db,
        "vibhags",
        vibhag_id
    )

    if not vibhag.is_active:

        raise HTTPException(
            400,
            "Selected Vibhag is inactive"
        )

    return vibhag


# ==========================================
# VALIDATE PARTICIPANT CATEGORY BADGE CODE
# ==========================================

async def validate_badge_code(
    db,
    badge_code,
    exclude_id=None
):

    if badge_code in RESERVED_BADGE_CODES:

        raise HTTPException(

            status_code=400,

            detail=(
                f"Badge code {badge_code} "
                "is reserved for system use"
            )
        )

    query = select(

        models.ParticipantCategory

    ).where(

        func.upper(
            models.ParticipantCategory.badge_code
        ) == badge_code
    )

    if exclude_id is not None:

        query = query.where(

            models.ParticipantCategory.id
            != exclude_id
        )

    result = await db.execute(query)

    existing = result.scalars().first()

    if existing:

        raise HTTPException(

            status_code=409,

            detail=(
                f"Badge code {badge_code} "
                "is already assigned to another category"
            )
        )

# ==========================================
# VALIDATE MASTER DATA VALUES
# ==========================================

async def validate_values(
    db,
    resource,
    values,
    record=None
):

    config = get_resource(resource)

    name = values[config["name_field"]]

    if name.strip().upper() == "NA":

        raise HTTPException(
            400,
            "NA is a reserved system value"
        )

    await check_duplicate(

        db,

        resource,

        name,

        exclude_id=record.id if record else None
    )

    if resource == "pranths":

        await validate_country(
            db,
            values["country_id"]
        )

        # Prevent moving a Pranth that already
        # has participant registrations.

        if (
            record
            and record.country_id != values["country_id"]
        ):

            result = await db.execute(

                select(models.Participant.id)

                .where(
                    models.Participant.pranth_id
                    == record.id
                )

                .limit(1)
            )

            if result.scalar_one_or_none() is not None:

                raise HTTPException(
                    409,
                    "Cannot change the country of a Pranth "
                    "with existing participants"
                )

    elif resource == "bhags":

        await validate_vibhag(
            db,
            values["vibhag_id"]
        )

        # Prevent moving a Bhag that already
        # has volunteer registrations.

        if (
            record
            and record.vibhag_id != values["vibhag_id"]
        ):

            result = await db.execute(

                select(models.Volunteer.id)

                .where(
                    models.Volunteer.bhag_id
                    == record.id
                )

                .limit(1)
            )

            if result.scalar_one_or_none() is not None:

                raise HTTPException(
                    409,
                    "Cannot change the Vibhag of a Bhag "
                    "with existing volunteers"
                )

    
    elif resource == "categories":

        await validate_badge_code(

            db,

            values["badge_code"],

            exclude_id=record.id if record else None
        )

        if record is not None:

            badge_code_changed = (

                record.badge_code
                != values["badge_code"]
            )

            region_requirement_changed = (

                record.requires_region
                != values["requires_region"]
            )

            if (
                badge_code_changed
                or region_requirement_changed
            ):

                result = await db.execute(

                    select(models.Participant.id)

                    .where(

                        models.Participant
                        .participant_category_id
                        == record.id
                    )

                    .limit(1)
                )

                existing_participant = (
                    result.scalar_one_or_none()
                )

                if existing_participant is not None:

                    raise HTTPException(

                        status_code=409,

                        detail=(
                            "Badge code and region requirements "
                            "cannot be changed after participants "
                            "have registered under this category"
                        )
                    )



# ==========================================
# COMMIT TRANSACTION
# ==========================================

async def commit_changes(db):

    try:

        await db.commit()

    except IntegrityError as exc:

        await db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Master data conflicts with an existing record"
        ) from exc


# ==========================================
# CREATE MASTER DATA RECORD
# ==========================================

async def create_record(
    db,
    current_user,
    resource,
    payload
):

    config = get_resource(resource)

    # Serialize master data changes.
    await get_settings(db, lock=True)

    values = payload.model_dump()

    await validate_values(
        db,
        resource,
        values
    )

    record = config["model"](
        **values,
        is_active=True
    )

    db.add(record)

    try:
        await db.flush()

    except IntegrityError as exc:

        await db.rollback()

        raise HTTPException(
            409,
            "Record already exists or conflicts with existing data"
        ) from exc

    response_record = serialize_record(
        resource,
        record
    )

    await create_audit_log(

        db=db,

        admin_user_id=current_user.id,

        action_type="CREATE",

        module="Master Data Management",

        description=(
            f'Created {config["label"]}: '
            f'{values[config["name_field"]]} '
            f'(ID: {record.id})'
        )
    )

    await commit_changes(db)

    return {

        "message": (
            f'{config["label"]} created successfully'
        ),

        "record": response_record
    }


# ==========================================
# UPDATE MASTER DATA RECORD
# ==========================================

async def update_record(
    db,
    current_user,
    resource,
    record_id,
    payload
):

    config = get_resource(resource)

    await get_settings(db, lock=True)

    record = await get_record(
        db,
        resource,
        record_id
    )

    protect_system_record(
        resource,
        record
    )

    values = payload.model_dump()

    await validate_values(

        db,

        resource,

        values,

        record=record
    )

    old_values = serialize_record(
        resource,
        record
    )

    for field in config["fields"]:

        setattr(
            record,
            field,
            values[field]
        )

    updated_values = serialize_record(
        resource,
        record
    )

    await create_audit_log(

        db=db,

        admin_user_id=current_user.id,

        action_type="UPDATE",

        module="Master Data Management",

        description=(
            f'Updated {config["label"]} '
            f'(ID: {record.id}). '
            f'Before: {old_values}. '
            f'After: {updated_values}'
        )
    )

    await commit_changes(db)

    return {

        "message": (
            f'{config["label"]} updated successfully'
        ),

        "record": updated_values
    }


# ==========================================
# VALIDATE DEACTIVATION
# ==========================================

async def validate_deactivation(
    db,
    resource,
    record
):

    if resource == "countries":

        settings = await get_settings(db)

        if settings.master_country_id == record.id:

            raise HTTPException(
                409,
                "Select another Master Country before "
                "removing this country"
            )

        result = await db.execute(

            select(models.Pranth.id)

            .where(

                models.Pranth.country_id == record.id,

                models.Pranth.is_active.is_(True)
            )

            .limit(1)
        )

        if result.scalar_one_or_none() is not None:

            raise HTTPException(
                409,
                "Deactivate all associated Pranths first"
            )

    elif resource == "vibhags":

        result = await db.execute(

            select(models.Bhag.id)

            .where(

                models.Bhag.vibhag_id == record.id,

                models.Bhag.is_active.is_(True)
            )

            .limit(1)
        )

        if result.scalar_one_or_none() is not None:

            raise HTTPException(
                409,
                "Deactivate all associated Bhags first"
            )

    elif resource == "categories":

        result = await db.execute(

            select(func.count(models.ParticipantCategory.id))

            .where(
                models.ParticipantCategory.is_active.is_(True)
            )
        )

        if result.scalar_one() <= 1:

            raise HTTPException(
                409,
                "At least one participant category must remain active"
            )

    elif resource == "country-codes":

        result = await db.execute(

            select(func.count(models.CountryCode.id))

            .where(
                models.CountryCode.is_active.is_(True)
            )
        )

        if result.scalar_one() <= 1:

            raise HTTPException(
                409,
                "At least one country calling code must remain active"
            )


# ==========================================
# ACTIVATE / DEACTIVATE RECORD
# ==========================================

async def change_record_status(
    db,
    current_user,
    resource,
    record_id,
    is_active
):

    config = get_resource(resource)

    await get_settings(db, lock=True)

    record = await get_record(
        db,
        resource,
        record_id
    )

    protect_system_record(
        resource,
        record
    )

    if record.is_active == is_active:

        return {

            "message": (
                f'{config["label"]} is already '
                f'{"active" if is_active else "inactive"}'
            ),

            "record": serialize_record(
                resource,
                record
            )
        }

    if is_active:

        # Validate parent before restoration.

        if resource == "pranths":

            await validate_country(
                db,
                record.country_id
            )

        elif resource == "bhags":

            await validate_vibhag(
                db,
                record.vibhag_id
            )

    else:

        await validate_deactivation(
            db,
            resource,
            record
        )

    record.is_active = is_active

    action = (
        "ACTIVATE"
        if is_active
        else "DEACTIVATE"
    )

    await create_audit_log(

        db=db,

        admin_user_id=current_user.id,

        action_type=action,

        module="Master Data Management",

        description=(
            f'{action} {config["label"]}: '
            f'{getattr(record, config["name_field"])} '
            f'(ID: {record.id})'
        )
    )

    response_record = serialize_record(
        resource,
        record
    )

    await commit_changes(db)

    return {

        "message": (
            f'{config["label"]} '
            f'{"restored" if is_active else "removed"} '
            "successfully"
        ),

        "record": response_record
    }


# ==========================================
# LIST RESOURCE RECORDS
# ==========================================

async def list_records(
    db,
    resource,
    active_only=False
):

    config = get_resource(resource)

    model = config["model"]

    name_column = getattr(
        model,
        config["name_field"]
    )

    query = select(model)

    if active_only:

        query = query.where(
            model.is_active.is_(True)
        )

    query = query.order_by(name_column)

    result = await db.execute(query)

    records = result.scalars().all()

    return [

        serialize_record(resource, record)

        for record in records

        if not is_system_record(resource, record)
    ]


# ==========================================
# BUILD REGISTRATION MASTER DATA
# ==========================================

async def build_master_data(
    db,
    active_only=False
):

    settings = await get_settings(db)

    countries = await list_records(
        db,
        "countries",
        active_only
    )

    pranths = await list_records(
        db,
        "pranths",
        active_only
    )

    vibhags = await list_records(
        db,
        "vibhags",
        active_only
    )

    bhags = await list_records(
        db,
        "bhags",
        active_only
    )

    country_codes = await list_records(
        db,
        "country-codes",
        active_only
    )

    categories = await list_records(
        db,
        "categories",
        active_only
    )

    # Ensure public registration lists never
    # contain children of inactive parents.

    if active_only:

        country_ids = {
            country["id"]
            for country in countries
        }

        vibhag_ids = {
            vibhag["id"]
            for vibhag in vibhags
        }

        pranths = [

            pranth for pranth in pranths

            if pranth["country_id"] in country_ids
        ]

        bhags = [

            bhag for bhag in bhags

            if bhag["vibhag_id"] in vibhag_ids
        ]

    master_country = await db.get(

        models.Country,

        settings.master_country_id
    )

    if (
        not master_country
        or not master_country.is_active
        or master_country.name.strip().upper() == "NA"
    ):

        raise HTTPException(
            503,
            "Master Country configuration is invalid"
        )

    return {

        "master_country_id": master_country.id,

        "master_country": master_country.name,

        "countries": countries,

        "pranths": pranths,

        "vibhags": vibhags,

        "bhags": bhags,

        "country_codes": country_codes,

        "participant_categories": categories
    }


# ==========================================
# GET ALL MASTER DATA — MASTER ONLY
# ==========================================

@router.get("/master-data")
async def get_master_data(

    db: AsyncSession = Depends(get_db)
):

    return await build_master_data(
        db,
        active_only=False
    )


# ==========================================
# PUBLIC REGISTRATION DATA
# ==========================================

@public_router.get("/registration")
async def get_registration_data(

    db: AsyncSession = Depends(get_db)
):

    return await build_master_data(
        db,
        active_only=True
    )


# ==========================================
# GET REGISTRATION SETTINGS
# ==========================================

@router.get("/registration-settings")
async def get_registration_settings(

    db: AsyncSession = Depends(get_db)
):

    settings = await get_settings(db)

    country = await db.get(

        models.Country,

        settings.master_country_id
    )

    return {

        "master_country_id": settings.master_country_id,

        "master_country": (
            country.name if country else None
        ),

        "updated_at": settings.updated_at
    }


# ==========================================
# CHANGE MASTER COUNTRY
# ==========================================

@router.patch("/registration-settings")
async def update_registration_settings(

    payload: schemas.MasterCountryUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(
        require_master
    )
):

    settings = await get_settings(
        db,
        lock=True
    )

    new_country = await validate_country(

        db,

        payload.master_country_id
    )

    if (
        settings.master_country_id
        == new_country.id
    ):

        return {

            "message": "Master Country is already selected",

            "master_country_id": new_country.id,

            "master_country": new_country.name
        }

    old_country = await db.get(

        models.Country,

        settings.master_country_id
    )

    old_country_name = (
        old_country.name
        if old_country else "Unknown"
    )

    settings.master_country_id = new_country.id

    settings.updated_by = current_user.id

    await create_audit_log(

        db=db,

        admin_user_id=current_user.id,

        action_type="UPDATE",

        module="Registration Settings",

        description=(
            f"Master Country changed from "
            f"{old_country_name} to {new_country.name}"
        )
    )

    response = {

        "message": "Master Country updated successfully",

        "master_country_id": new_country.id,

        "master_country": new_country.name
    }

    await commit_changes(db)

    return response


# ==========================================
# CREATE COUNTRY
# ==========================================

@router.post("/countries", status_code=201)
async def create_country(

    payload: schemas.CountryCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "countries", payload
    )


# ==========================================
# UPDATE COUNTRY
# ==========================================

@router.patch("/countries/{record_id}")
async def update_country(

    record_id: int,

    payload: schemas.CountryUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "countries",
        record_id, payload
    )


# ==========================================
# CREATE PRANTH
# ==========================================

@router.post("/pranths", status_code=201)
async def create_pranth(

    payload: schemas.PranthCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "pranths", payload
    )


# ==========================================
# UPDATE PRANTH
# ==========================================

@router.patch("/pranths/{record_id}")
async def update_pranth(

    record_id: int,

    payload: schemas.PranthUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "pranths",
        record_id, payload
    )


# ==========================================
# CREATE VIBHAG
# ==========================================

@router.post("/vibhags", status_code=201)
async def create_vibhag(

    payload: schemas.VibhagCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "vibhags", payload
    )


# ==========================================
# UPDATE VIBHAG
# ==========================================

@router.patch("/vibhags/{record_id}")
async def update_vibhag(

    record_id: int,

    payload: schemas.VibhagUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "vibhags",
        record_id, payload
    )


# ==========================================
# CREATE BHAG
# ==========================================

@router.post("/bhags", status_code=201)
async def create_bhag(

    payload: schemas.BhagCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "bhags", payload
    )


# ==========================================
# UPDATE BHAG
# ==========================================

@router.patch("/bhags/{record_id}")
async def update_bhag(

    record_id: int,

    payload: schemas.BhagUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "bhags",
        record_id, payload
    )


# ==========================================
# CREATE COUNTRY CODE
# ==========================================

@router.post("/country-codes", status_code=201)
async def create_country_code(

    payload: schemas.CountryCodeCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "country-codes", payload
    )


# ==========================================
# UPDATE COUNTRY CODE
# ==========================================

@router.patch("/country-codes/{record_id}")
async def update_country_code(

    record_id: int,

    payload: schemas.CountryCodeUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "country-codes",
        record_id, payload
    )


# ==========================================
# CREATE PARTICIPANT CATEGORY
# ==========================================

@router.post("/categories", status_code=201)
async def create_category(

    payload: schemas.ParticipantCategoryCreateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await create_record(
        db, current_user, "categories", payload
    )


# ==========================================
# UPDATE PARTICIPANT CATEGORY
# ==========================================

@router.patch("/categories/{record_id}")
async def update_category(

    record_id: int,

    payload: schemas.ParticipantCategoryUpdateRequest,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await update_record(
        db, current_user, "categories",
        record_id, payload
    )


# ==========================================
# GENERIC RESOURCE ENDPOINTS
#
# IMPORTANT:
# Keep these below the explicit endpoints.
# ==========================================

@router.get("/{resource}")
async def get_resource_records(

    resource: str,

    db: AsyncSession = Depends(get_db)
):

    return await list_records(
        db,
        resource,
        active_only=False
    )


@router.patch("/{resource}/{record_id}/status")
async def update_resource_status(

    resource: str,

    record_id: int,

    payload: schemas.MasterDataStatusUpdate,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await change_record_status(

        db,

        current_user,

        resource,

        record_id,

        payload.is_active
    )


@router.delete("/{resource}/{record_id}")
async def delete_resource_record(

    resource: str,

    record_id: int,

    db: AsyncSession = Depends(get_db),

    current_user: models.User = Depends(require_master)
):

    return await change_record_status(

        db,

        current_user,

        resource,

        record_id,

        False
    )
