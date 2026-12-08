import os
import logging
import re
import models

from sqlalchemy import select

from dotenv import load_dotenv

from utils.security import (
    encrypt_data,
    hash_for_search,
    hash_password
)

from database import AsyncSessionLocal


load_dotenv()

logger = logging.getLogger(__name__)


# ==========================================
# DEFAULT MASTER DATA
# ==========================================

DEFAULT_ROLES = [
    "Master",
    "Admin",
    "Team Lead",
    "Team Member"
]


DEFAULT_TEAMS = [
    "Travel",
    "Accommodation",
    "Visa"
]



DEFAULT_CATEGORIES = {

    "Pranth": {
        "badge_code": "PR",
        "requires_region": True
    },

    "Arab Region": {
        "badge_code": "AR",
        "requires_region": True
    },

    "Viswa Vibhag": {
        "badge_code": "VV",
        "requires_region": False
    },

    "Bharat": {
        "badge_code": "BH",
        "requires_region": False
    }
}



DEFAULT_COUNTRIES = [
    "Bahrain",
    "Egypt",
    "Kingdom of Saudi Arabia (KSA)",
    "Kuwait",
    "Oman",
    "Qatar",
    "United Arab Emirates (UAE)",
    "NA"
]


DEFAULT_MASTER_COUNTRY = "Oman"


DEFAULT_PRANTH_MAPPING = {
    "Bahrain": "Bahrain",
    "Egypt": "Egypt",

    "KSA Poorvam":
        "Kingdom of Saudi Arabia (KSA)",

    "KSA Madhyam":
        "Kingdom of Saudi Arabia (KSA)",

    "KSA Paschim":
        "Kingdom of Saudi Arabia (KSA)",

    "Kuwait": "Kuwait",

    "Muscat": "Oman",
    "Salalah": "Oman",

    "Qatar": "Qatar",

    "UAE Utharam":
        "United Arab Emirates (UAE)",

    "UAE Madhyam":
        "United Arab Emirates (UAE)",

    "UAE Dakshinam":
        "United Arab Emirates (UAE)",

    "NA": "NA"
}


DEFAULT_COUNTRY_CODES = {
    "UAE": "+971",
    "Bahrain": "+973",
    "Egypt": "+20",
    "KSA": "+966",
    "Kuwait": "+965",
    "Oman": "+968",
    "Qatar": "+974",
    "India": "+91",
    "USA": "+1",
    "UK": "+44"
}


DEFAULT_VIBHAG_BHAG_MAPPING = {
    "Ruwi Vibhag": [
        "Wadi kabir",
        "Ruwi",
        "Amerat"
    ],

    "Ghala Vibhag": [
        "Alkuwair",
        "Ghubra",
        "Ghala",
        "Al Ansab"
    ],

    "Seeb Vibhag": [
        "Mawelah",
        "Seeb"
    ],

    "Barka Vibhag": [
        "Barka",
        "Musanna"
    ],

    "Sohar Vibhag": [
        "Sohar",
        "Liwa",
        "Buraimi"
    ],

    "Nizwa Vibhag": [
        "Ibri",
        "Nizwa",
        "Haima"
    ],

    "Sur Vibhag": [
        "Ibra",
        "Jalan",
        "Sur"
    ]
}


# ==========================================
# GENERIC GET OR CREATE
# ==========================================

async def get_or_create(
    db,
    model,
    lookup,
    defaults=None
):
    result = await db.execute(
        select(model).filter_by(**lookup)
    )

    instance = result.scalars().first()

    if instance is not None:
        return instance

    values = {
        **(defaults or {}),
        **lookup
    }

    instance = model(**values)

    db.add(instance)

    await db.flush()

    return instance


# ==========================================
# 1. SEED REQUIRED ROLES
# ==========================================

async def seed_roles(db):

    role_map = {}

    for role_name in DEFAULT_ROLES:

        role = await get_or_create(
            db,
            models.Role,
            {"role_name": role_name}
        )

        role_map[role_name] = role.id

    return role_map


# ==========================================
# 2. SEED REQUIRED TEAMS
# ==========================================

async def seed_teams(db):

    for team_name in DEFAULT_TEAMS:

        await get_or_create(
            db,
            models.Team,
            {"name": team_name}
        )


# ==========================================
# 3. SEED REGISTRATION MASTER DATA
# ==========================================

async def seed_registration_data(db):

    settings = await db.get(
        models.RegistrationSettings,
        1
    )

    # Registration data was already initialized.
    # Never overwrite Master's changes.

    if settings is not None:

        logger.info(
            "Registration master data already initialized"
        )

        return

    logger.info(
        "Initializing registration master data"
    )

    # ======================================
    # PARTICIPANT CATEGORIES
    # ======================================

    for name, config in DEFAULT_CATEGORIES.items():

        await get_or_create(

            db,

            models.ParticipantCategory,

            {"name": name},

            {
                "badge_code": config["badge_code"],

                "requires_region":
                    config["requires_region"],

                "is_active": True
            }
        )


    # ======================================
    # COUNTRIES
    # ======================================

    country_map = {}

    for country_name in DEFAULT_COUNTRIES:

        country = await get_or_create(

            db,

            models.Country,

            {"name": country_name},

            {"is_active": True}
        )

        country_map[country_name] = country.id

    # ======================================
    # PRANTHS
    # ======================================

    for pranth_name, country_name in (
        DEFAULT_PRANTH_MAPPING.items()
    ):

        await get_or_create(

            db,

            models.Pranth,

            {"name": pranth_name},

            {
                "country_id": country_map[country_name],
                "is_active": True
            }
        )

    # ======================================
    # VIBHAGS AND BHAGS
    # ======================================

    for vibhag_name, bhags in (
        DEFAULT_VIBHAG_BHAG_MAPPING.items()
    ):

        vibhag = await get_or_create(

            db,

            models.Vibhag,

            {"name": vibhag_name},

            {"is_active": True}
        )

        for bhag_name in bhags:

            await get_or_create(

                db,

                models.Bhag,

                {"name": bhag_name},

                {
                    "vibhag_id": vibhag.id,
                    "is_active": True
                }
            )

    # ======================================
    # COUNTRY CALLING CODES
    # ======================================

    for country_name, dial_code in (
        DEFAULT_COUNTRY_CODES.items()
    ):

        await get_or_create(

            db,

            models.CountryCode,

            {"country_name": country_name},

            {
                "dial_code": dial_code,
                "is_active": True
            }
        )

    # ======================================
    # INITIAL REGISTRATION SETTINGS
    # ======================================

    settings = models.RegistrationSettings(

        id=1,

        master_country_id=country_map[
            DEFAULT_MASTER_COUNTRY
        ],

        updated_by=None
    )

    db.add(settings)

    await db.flush()

    logger.info(
        "Registration master data initialized successfully"
    )


# ==========================================
# 4. SEED MASTER ADMIN
# ==========================================

async def seed_master_admin(db, role_map):

    result = await db.execute(

        select(models.Volunteer).where(

            models.Volunteer.role_id
            == role_map["Master"]
        )
    )

    existing_master = result.scalars().first()

    if existing_master:

        logger.info(
            "Master Admin already exists"
        )

        return

    # ======================================
    # READ ENVIRONMENT VARIABLES
    # ======================================

    master_name = os.getenv(
        "MASTER_ADMIN_NAME",
        "MASTER ADMIN"
    ).strip().upper()

    master_email = os.getenv(
        "MASTER_ADMIN_EMAIL",
        ""
    ).strip().lower()

    master_mobile = os.getenv(
        "MASTER_ADMIN_MOBILE",
        ""
    ).strip()

    master_mobile_code = os.getenv(
        "MASTER_ADMIN_MOBILE_CODE",
        "+968"
    ).strip()

    master_password = os.getenv(
        "MASTER_ADMIN_PASSWORD",
        ""
    )

    # ======================================
    # VALIDATION
    # ======================================

    if not all([
        master_name,
        master_email,
        master_mobile,
        master_password
    ]):

        raise ValueError(
            "Master Admin credentials are missing in .env"
        )

    if len(master_password) < 10:

        raise ValueError(
            "Master Admin password must be at least 10 characters"
        )

    if len(master_password.encode("utf-8")) > 72:

        raise ValueError(
            "Master Admin password exceeds 72 bytes"
        )

    if not re.fullmatch(
        r"\d{7,15}",
        master_mobile
    ):

        raise ValueError(
            "Invalid Master Admin mobile number"
        )

    if not re.fullmatch(
        r"\+\d{1,4}",
        master_mobile_code
    ):

        raise ValueError(
            "Invalid Master Admin mobile country code"
        )

    # ======================================
    # HASH CONTACT INFORMATION
    # ======================================

    email_hash = hash_for_search(
        master_email
    )

    mobile_hash = hash_for_search(
        master_mobile
    )

    # ======================================
    # DUPLICATE CHECK
    # ======================================

    result = await db.execute(

        select(models.User).where(

            (models.User.email_hash == email_hash)

            |

            (models.User.mobile_hash == mobile_hash)

            |

            (models.User.whatsapp_hash == mobile_hash)
        )
    )

    if result.scalars().first():

        raise ValueError(
            "Master Admin contact details already belong "
            "to another account"
        )

    # ======================================
    # CREATE MASTER USER
    # ======================================

    master_user = models.User(

        full_name=master_name,

        email=encrypt_data(master_email),

        email_hash=email_hash,

        mobile_code=master_mobile_code,

        mobile_number=encrypt_data(
            master_mobile
        ),

        mobile_hash=mobile_hash,

        whatsapp_code=master_mobile_code,

        whatsapp_number=encrypt_data(
            master_mobile
        ),

        whatsapp_hash=mobile_hash,

        password=hash_password(
            master_password
        ),

        badge_id="AR2026MA0001",

        is_blacklisted=False
    )

    db.add(master_user)

    await db.flush()

    # ======================================
    # CREATE MASTER VOLUNTEER
    # ======================================

    master_volunteer = models.Volunteer(

        user_id=master_user.id,

        role_id=role_map["Master"],

        team_id=None,

        approval_status="Approved",

        photo_path=None,

        vibhag_id=None,

        bhag_id=None,

        yoga=None
    )

    db.add(master_volunteer)

    await db.flush()

    logger.info(
        "Master Admin account initialized"
    )


# ==========================================
# 5. SEED BADGE COUNTERS
# ==========================================

async def seed_badge_counter(db):

    badge_sources = [
        ("main", models.User),
        ("accompanying", models.Accompanying)
    ]

    for entity_type, model in badge_sources:

        result = await db.execute(

            select(models.BadgeCounter)

            .where(
                models.BadgeCounter.entity_type
                == entity_type
            )

            .with_for_update()
        )

        counter = result.scalars().first()

        # Preserve existing counters.
        # Never reset them on startup.

        if counter is not None:
            continue

        result = await db.execute(

            select(model.badge_id).where(
                model.badge_id.is_not(None)
            )
        )

        badge_ids = result.scalars().all()

        max_number = 0

        for badge_id in badge_ids:

            match = re.search(
                r"(\d{4})$",
                badge_id
            )

            if match:

                max_number = max(
                    max_number,
                    int(match.group(1))
                )

        counter = models.BadgeCounter(

            entity_type=entity_type,

            last_number=max_number
        )

        db.add(counter)

    await db.flush()


# ==========================================
# MAIN SEED FUNCTION
# ==========================================

async def seed_master_data():

    async with AsyncSessionLocal() as db:

        try:

            # 1. Required roles

            role_map = await seed_roles(db)

            # 2. Required teams

            await seed_teams(db)

            # 3. Registration master data

            await seed_registration_data(db)

            # 4. Master Admin account

            await seed_master_admin(
                db,
                role_map
            )

            # 5. Badge counters

            await seed_badge_counter(db)

            # Commit everything together

            await db.commit()

            logger.info(
                "All master data initialized successfully"
            )

            print(
                "Master data initialization complete"
            )

        except Exception:

            await db.rollback()

            logger.exception(
                "Failed to initialize master data"
            )

            raise
