import models

from sqlalchemy import select, func, Integer
from sqlalchemy.future import select
from sqlalchemy.sql import cast
from utils.security import encrypt_data, hash_for_search, hash_password
from database import AsyncSessionLocal

async def seed_badge_counter(db):

    # =========================
    # 🔹 MAIN (USER TABLE)
    # =========================
    result = await db.execute(
        select(
            func.max(
                cast(func.right(models.User.badge_id, 4), Integer)
            )
        ).where(models.User.badge_id != None)
    )

    max_main = result.scalar() or 0

    # =========================
    # 🔹 MAIN COUNTER
    # =========================
    result = await db.execute(
        select(models.BadgeCounter)
        .where(models.BadgeCounter.entity_type == "main")
    )
    counter = result.scalars().first()

    if not counter:
        counter = models.BadgeCounter(
            entity_type="main",
            last_number=max_main
        )
        db.add(counter)
    else:
        counter.last_number = max_main

    # =========================
    # 🔹 ACCOMPANYING
    # =========================
    result = await db.execute(
        select(
            func.max(
                cast(func.right(models.Accompanying.badge_id, 4), Integer)
            )
        ).where(models.Accompanying.badge_id != None)
    )

    max_acc = result.scalar() or 0

    result = await db.execute(
        select(models.BadgeCounter)
        .where(models.BadgeCounter.entity_type == "accompanying")
    )
    acc_counter = result.scalars().first()

    if not acc_counter:
        acc_counter = models.BadgeCounter(
            entity_type="accompanying",
            last_number=max_acc
        )
        db.add(acc_counter)
    else:
        acc_counter.last_number = max_acc

    await db.commit()

async def seed_master_data():
    async with AsyncSessionLocal() as db:
        try:
            
            # =========================
            # 1. ROLES
            # =========================
            roles = ["Admin", "Team Lead", "Team Member"]

            role_map = {}

            for role in roles:
                res = await db.execute(
                    select(models.Role).where(models.Role.role_name == role)
                )
                role_obj = res.scalars().first()

                if not role_obj:
                    role_obj = models.Role(role_name=role)
                    db.add(role_obj)
                    await db.flush()

                role_map[role] = role_obj.id

            # =========================
            # 2. PARTICIPANT CATEGORY
            # =========================
            categories = ["Pranth", "Arab Region", "Viswa Vibhag", "Bharat"]

            for cat in categories:
                res = await db.execute(
                    select(models.ParticipantCategory).where(models.ParticipantCategory.name == cat)
                )
                if not res.scalars().first():
                    db.add(models.ParticipantCategory(name=cat))

            # =========================
            # 3. COUNTRIES
            # =========================
            countries = [
                "Bahrain",
                "Egypt",
                "Kingdom of Saudi Arabia (KSA)",
                "Kuwait",
                "Oman",
                "Qatar",
                "United Arab Emirates (UAE)",
                "NA"
            ]

            country_map = {}

            for c in countries:
                res = await db.execute(
                    select(models.Country).where(models.Country.name == c)
                )
                country = res.scalars().first()

                if not country:
                    country = models.Country(name=c)
                    db.add(country)
                    await db.flush()

                country_map[c] = country.id

            # =========================
            # 4. PRANTH (WITH MAPPING)
            # =========================
            PRANTH_TO_COUNTRY_MAP = {
                "Bahrain": "Bahrain",
                "Egypt": "Egypt",
                "KSA Poorvam": "Kingdom of Saudi Arabia (KSA)",
                "KSA Madhyam": "Kingdom of Saudi Arabia (KSA)",
                "KSA Utharam": "Kingdom of Saudi Arabia (KSA)",
                "Kuwait": "Kuwait",
                "Muscat": "Oman",
                "Salalah": "Oman",
                "Qatar": "Qatar",
                "UAE Utharam": "United Arab Emirates (UAE)",
                "UAE Madhyam": "United Arab Emirates (UAE)",
                "UAE Dakshinam": "United Arab Emirates (UAE)",
                "NA": "NA"
            }

            for pranth_name, country_name in PRANTH_TO_COUNTRY_MAP.items():
                res = await db.execute(
                    select(models.Pranth).where(models.Pranth.name == pranth_name)
                )
                if not res.scalars().first():
                    db.add(
                        models.Pranth(
                            name=pranth_name,
                            country_id=country_map[country_name]
                        )
                    )

            # =========================
            # 5. TEAMS
            # =========================
            teams = ["Travel", "Accommodation", "Visa"]

            team_map = {}

            for team in teams:
                res = await db.execute(
                    select(models.Team).where(models.Team.name == team)
                )
                team_obj = res.scalars().first()

                if not team_obj:
                    team_obj = models.Team(name=team)
                    db.add(team_obj)
                    await db.flush()

                team_map[team] = team_obj.id

            # =========================
            # 6. VIBHAG & BHAG
            # =========================
            vibhag_bhag_map = {
                "Ruwi Vibhag": ["Wadi kabir", "Ruwi", "Amerat"],
                "Ghala Vibhag": ["Alkuwair", "Ghubra", "Ghala", "Al Ansab"],
                "Seeb Vibhag": ["Mawelah", "Seeb"],
                "Barka Vibhag": ["Barka", "Musanna"],
                "Sohar Vibhag": ["Sohar", "Liwa", "Buraimi"],
                "Nizwa Vibhag": ["Ibri", "Nizwa", "Haima"],
                "Sur Vibhag": ["Ibra", "Jalan", "Sur"]
            }

            for vibhag_name, bhags in vibhag_bhag_map.items():
                res = await db.execute(
                    select(models.Vibhag).where(models.Vibhag.name == vibhag_name)
                )
                vibhag = res.scalars().first()

                if not vibhag:
                    vibhag = models.Vibhag(name=vibhag_name)
                    db.add(vibhag)
                    await db.flush()

                for bhag_name in bhags:
                    res = await db.execute(
                        select(models.Bhag).where(models.Bhag.name == bhag_name)
                    )
                    if not res.scalars().first():
                        db.add(
                            models.Bhag(
                                name=bhag_name,
                                vibhag_id=vibhag.id
                            )
                        )

            # =========================
            # 7. PREFILL ADMIN & TEAM LEADS
            # =========================
            users = [
                {
                    "name": "ADMIN 1",
                    "email": "admin1@arps.com",
                    "mobile": "1234567891",
                    "password": "admin1$123",
                    "role": "Admin",
                    "team": None,
                    "photo_path": "uploads/volunteer/photos/admin1_photo.jpg",
                    "badge_id": "AR2026AD0001"
                },
                {
                    "name": "ADMIN 2",
                    "email": "admin2@arps.com",
                    "mobile": "1234567892",
                    "password": "admin2$123",
                    "role": "Admin",
                    "team": None,
                    "photo_path": "uploads/volunteer/photos/admin2_photo.jpg",
                    "badge_id": "AR2026AD0002"
                },

                                {
                    "name": "ADMIN 3",
                    "email": "admin3@arps.com",
                    "mobile": "1234567893",
                    "password": "admin3$123",
                    "role": "Admin",
                    "team": None,
                    "photo_path": "uploads/volunteer/photos/admin2_photo.jpg",
                    "badge_id": "AR2026AD0003"
                },
                                {
                    "name": "ADMIN 4",
                    "email": "admin4@arps.com",
                    "mobile": "1234567894",
                    "password": "admin4$123",
                    "role": "Admin",
                    "team": None,
                    "photo_path": "uploads/volunteer/photos/admin2_photo.jpg",
                    "badge_id": "AR2026AD0004"
                },
                {
                    "name": "ADMIN 5",
                    "email": "admin5@arps.com",
                    "mobile": "1234567895",
                    "password": "admin5$123",
                    "role": "Admin",
                    "team": None,
                    "photo_path": "uploads/volunteer/photos/admin2_photo.jpg",
                    "badge_id": "AR2026AD0005"
                },
                {
                    "name": "Abhinav Makkoottan",
                    "email": "visa@arps.com",
                    "mobile": "1234567890",
                    "password": "visalead$123",
                    "role": "Team Lead",
                    "team": "Visa",
                    "photo_path": "uploads/volunteer/photos/visa_lead_photo.jpg",
                    "badge_id": "ARPS2026VL0003"
                }
            ]

            for u in users:
                email_hash = hash_for_search(u["email"])

                res = await db.execute(
                    select(models.User).where(models.User.email_hash == email_hash)
                )
                if res.scalars().first():
                    continue

                user = models.User(
                    full_name=u["name"],
                    email=encrypt_data(u["email"]),
                    email_hash=email_hash,
                    mobile_number=encrypt_data(u["mobile"]),
                    mobile_hash=hash_for_search(u["mobile"]),
                    whatsapp_number=encrypt_data(u["mobile"]),
                    whatsapp_hash=hash_for_search(u["mobile"]),
                    password=hash_password(u["password"]),
                    badge_id=u.get("badge_id")
                )

                db.add(user)
                await db.flush()

                volunteer = models.Volunteer(
                    user_id=user.id,
                    role_id=role_map[u["role"]],
                    team_id=team_map.get(u["team"]) if u["team"] else None,
                    approval_status="Approved",
                    photo_path=u.get("photo_path"),
                    # badge_id=u.get("badge_id"),

                    # rest NULL (as per your requirement)
                    vibhag_id=None,
                    bhag_id=None,
                    yoga=None,
                )

                db.add(volunteer)

            # =========================
            # COMMIT
            # =========================
            await db.commit()
            await seed_badge_counter(db)
            print("✅ ALL master data seeded successfully")

        except Exception as e:
            await db.rollback()
            print(f"❌ Error seeding database: {e}")
