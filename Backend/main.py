from routers import admin
from database import engine, Base, get_db
from fastapi.middleware.cors import CORSMiddleware
# from fastapi import FastAPI, Depends, HTTPException
# from pydantic import EmailStr
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy.future import select
# from email_utils import send_recovery_email, send_registration_email
# from seed import seed_master_data
# from schemas import LoginRequest
# from utils.security import verify_password
# import models
# from fastapi import Depends, HTTPException, Response
# from schemas import LoginRequest, LoginResponse,ForgotPasswordRequest, ResetPasswordRequest
# from utils.jwt import create_access_token
# from fastapi import Depends
# from utils.dependencies import get_current_user
# from utils.jwt import verify_token
# from utils.security import hash_password, encrypt_data, hash_for_search
# from utils.jwt import create_reset_token
# from fastapi import BackgroundTasks
# from fastapi import APIRouter, Depends, Form, File, UploadFile
# from fastapi import Depends, Form, File, UploadFile
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy.future import select
# from datetime import date
# import models

# from fastapi import APIRouter, Depends, Form, File, UploadFile
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy.future import select
# from datetime import date
# import models
# from pydantic import TypeAdapter

# router = APIRouter()


# from datetime import date
# import re, os, shutil, uuid

# import models
# from database import get_db

# router = APIRouter()

# UPLOAD_DIR = "uploads/passports"
# PHOTO_DIR = "uploads/photos"

# os.makedirs(UPLOAD_DIR, exist_ok=True)
# os.makedirs(PHOTO_DIR, exist_ok=True)

# from utils.security import hash_for_search, decrypt_data
# app = FastAPI()  

# origins = ["http://localhost:3000", "http://localhost:5173"]
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=origins,
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )




# from fastapi import HTTPException, Response
# from pydantic import TypeAdapter, EmailStr

# from fastapi import HTTPException, Depends, Response
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy.future import select
# from sqlalchemy.orm import selectinload

# import models
# from database import get_db
# from schemas import LoginRequest, LoginResponse
# from utils.security import verify_password, hash_for_search, decrypt_data
# from utils.jwt import create_access_token


# @app.post("/login", response_model=LoginResponse)
# async def login_user(
#     payload: LoginRequest,
#     response: Response,
#     db: AsyncSession = Depends(get_db)
# ):
#     try:
#         # =========================
#         # 🔐 HASH EMAIL FOR SEARCH
#         # =========================
#         email_hash = hash_for_search(payload.email)

#         # =========================
#         # 🔍 FETCH USER + RELATIONS
#         # =========================
#         result = await db.execute(
#             select(models.User)
#             .options(
#                 selectinload(models.User.participant),
#                 selectinload(models.User.volunteer).selectinload(models.Volunteer.role)
#             )
#             .where(models.User.email_hash == email_hash)
#         )

#         user = result.scalars().first()

#         if not user:
#             raise HTTPException(status_code=401, detail="Invalid email or password")

#         # =========================
#         # 🔐 VERIFY PASSWORD
#         # =========================
#         if not verify_password(payload.password, user.password):
#             raise HTTPException(status_code=401, detail="Invalid email or password")

#         # =========================
#         # 🎭 DETERMINE ROLE
#         # =========================
#         if user.participant:
#             role = "participant"

#         elif user.volunteer:
#             role = user.volunteer.role.role_name  # e.g. Admin / Team Lead

#         else:
#             role = "unknown"

        
#         # =========================
#         # 🎟️ CREATE TOKEN
#         # =========================
#         token_data = {
#             "sub": str(user.id),
#             "role": role,
#             "name": user.full_name
#         }

#         access_token = create_access_token(token_data)

#         # =========================
#         # 🍪 SET COOKIE (OPTIONAL)
#         # =========================
#         response.set_cookie(
#             key="access_token",
#             value=access_token,
#             httponly=True,
#             max_age=3600,
#             samesite="lax",
#             secure=False  # ⚠️ True in production
#         )

#         # =========================
#         # ✅ RESPONSE
#         # =========================
#         return {
#             "message": "Login successful",
#             "user_id": user.id,
#             "name": user.full_name,
#             "role": role,
#             "access_token": access_token  # optional (for frontend)
#         }

#     except HTTPException as e:
#         raise e

#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))


# import re
# import uuid
# import magic
# from datetime import datetime
# from fastapi import HTTPException

# ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]
# MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB


# async def validate_file(file: UploadFile):
#     if not file:
#         return None

#     content = await file.read()

#     # Size check
#     if len(content) > MAX_FILE_SIZE:
#         raise HTTPException(status_code=400, detail="File too large (max 5MB)")

#     # MIME type check
#     mime = magic.from_buffer(content, mime=True)
#     if mime not in ALLOWED_MIME_TYPES:
#         raise HTTPException(status_code=400, detail=f"Invalid file type: {mime}")

#     await file.seek(0)
#     return content


# def generate_filename(file: UploadFile, folder: str):
#     ext = file.filename.split(".")[-1]
#     return f"{folder}/{uuid.uuid4()}.{ext}"


# import os, shutil, uuid

# UPLOAD_DIR = "uploads/passports"
# PHOTO_DIR = "uploads/photos"

# os.makedirs(UPLOAD_DIR, exist_ok=True)
# os.makedirs(PHOTO_DIR, exist_ok=True)

# import os, shutil, uuid

# async def save_file(file: UploadFile, folder: str):
#     if not file:
#         return None

#     ext = file.filename.split(".")[-1]
#     filename = f"{uuid.uuid4()}.{ext}"

#     file_path = os.path.join(folder, filename)

#     with open(file_path, "wb") as buffer:
#         shutil.copyfileobj(file.file, buffer)

#     # ✅ FIX PATH FOR WEB
#     file_path = file_path.replace("\\", "/")

#     return file_path

# CATEGORY_CODE_MAP = {
#     "Viswa Vibhag": "VV",
#     "Bharat": "BH",
#     "Pranth": "PR",
#     "Arab Region": "AR"
# }


# import random

# async def generate_badge(db, category_name: str):
#     code = CATEGORY_CODE_MAP.get(category_name)

#     if not code:
#         raise Exception("Invalid category")

#     while True:
#         number = random.randint(1000, 9999)
#         badge = f"ARPS2026{code}{number}"

#         # check uniqueness
#         result = await db.execute(
#             select(models.Participant).where(models.Participant.badge_id == badge)
#         )

#         if not result.scalars().first():
#             return badge

# from fastapi import HTTPException, BackgroundTasks
# from sqlalchemy.future import select
# from datetime import date
# import re

# @app.post("/register")
# async def register_participant(
#     background_tasks: BackgroundTasks,

#     fullName: str = Form(...),
#     dob: date = Form(...),
#     gender: str = Form(...),
#     age: int = Form(...),
#     email: str = Form(...),

#     mobileCode: str = Form(...),
#     mobileNumber: str = Form(...),
#     whatsappCode: str = Form(...),
#     whatsappNumber: str = Form(...),

#     participantCategory: str = Form(...),
#     selectedPranth: str = Form(...),
#     selectedCountry: str = Form(...),

#     currentResponsibility: str = Form(...),

#     passportNumber: str = Form(None),
#     dateOfIssue: date = Form(None),
#     dateOfExpiry: date = Form(None),
#     placeOfIssue: str = Form(None),

#     visaRequired: str = Form(...),

#     passportFile: UploadFile = File(None),
#     photoFile: UploadFile = File(...),

#     db: AsyncSession = Depends(get_db)
# ):
#     try:
#         TypeAdapter(EmailStr).validate_python(email)
#     except Exception:
#         raise HTTPException(status_code=400, detail="Invalid email format")
#     # ✅ ADD THIS BLOCK HERE
#     if photoFile:
#         await validate_file(photoFile)

#     if selectedCountry != "Oman" and passportFile:
#         await validate_file(passportFile)
    

#     if not re.match(r"^[A-Z\s]+$", fullName):
#         raise HTTPException(400, "Full name must be uppercase letters only")
    
#     if not re.match(r"^\d{7,15}$", mobileNumber):
#         raise HTTPException(400, "Invalid mobile number")

#     if not re.match(r"^\d{7,15}$", whatsappNumber):
#         raise HTTPException(400, "Invalid whatsapp number")
#     if selectedCountry != "Oman":
#         if not passportNumber or not re.match(r"^[A-Za-z0-9]+$", passportNumber):
#             raise HTTPException(400, "Invalid passport number")
        
#     if not re.match(r"^[A-Za-z\s]+$", currentResponsibility):
#         raise HTTPException(400, "Invalid responsibility")
    
#     today = date.today()

#     if selectedCountry != "Oman":
#         if dateOfIssue >= today:
#             raise HTTPException(400, "Date of issue must be before today")

#         if dateOfExpiry <= today:
#             raise HTTPException(400, "Expiry must be after today")

#         if dateOfIssue >= dateOfExpiry:
#             raise HTTPException(400, "Expiry must be after issue date")
#     try:
#         # =========================
#         # 🔐 HASH (FOR SEARCH)
#         # =========================
#         email_hash = hash_for_search(email)
#         mobile_hash = hash_for_search(mobileNumber)
#         whatsapp_hash = hash_for_search(whatsappNumber)
#         passport_hash = hash_for_search(passportNumber) if passportNumber else None

#         # =========================
#         # 🚫 DUPLICATE CHECKS
#         # =========================
#         if (await db.execute(
#             select(models.User).where(models.User.email_hash == email_hash)
#         )).scalars().first():
#             raise HTTPException(400, "Email already exists")

#         if (await db.execute(
#             select(models.User).where(models.User.mobile_hash == mobile_hash)
#         )).scalars().first():
#             raise HTTPException(400, "Mobile already exists")

#         if (await db.execute(
#             select(models.User).where(models.User.whatsapp_hash == whatsapp_hash)
#         )).scalars().first():
#             raise HTTPException(400, "Whatsapp already exists")

#         if passport_hash:
#             if (await db.execute(
#                 select(models.PassportDetails).where(
#                     models.PassportDetails.passport_hash == passport_hash
#                 )
#             )).scalars().first():
#                 raise HTTPException(400, "Passport already exists")

#         # =========================
#         # 🔐 ENCRYPT DATA
#         # =========================
#         encrypted_email = encrypt_data(email)
#         encrypted_mobile = encrypt_data(mobileNumber)
#         encrypted_whatsapp = encrypt_data(whatsappNumber)
#         encrypted_passport = encrypt_data(passportNumber) if passportNumber else None

#         # =========================
#         # 🔐 PASSWORD
#         # =========================
#         raw_password = passportNumber if selectedCountry != "Oman" else mobileNumber
#         hashed_password = hash_password(raw_password)

#         # =========================
#         # 👤 USER
#         # =========================
#         user = models.User(
#             full_name=fullName,

#             email=encrypted_email,
#             email_hash=email_hash,

#             mobile_code=mobileCode,
#             mobile_number=encrypted_mobile,
#             mobile_hash=mobile_hash,

#             whatsapp_code=whatsappCode,
#             whatsapp_number=encrypted_whatsapp,
#             whatsapp_hash=whatsapp_hash,

#             password=hashed_password
#         )

#         db.add(user)
#         await db.flush()

#         # =========================
#         # MASTER DATA
#         # =========================
#         category = (await db.execute(
#             select(models.ParticipantCategory).where(
#                 models.ParticipantCategory.name == participantCategory
#             )
#         )).scalars().first()

#         pranth = (await db.execute(
#             select(models.Pranth).where(models.Pranth.name == selectedPranth)
#         )).scalars().first()

#         country = (await db.execute(
#             select(models.Country).where(models.Country.name == selectedCountry)
#         )).scalars().first()
#         badge_id = await generate_badge(db, participantCategory)

#         # =========================
#         # PARTICIPANT
#         # =========================
#         participant = models.Participant(
#             user_id=user.id,
#             participant_category_id=category.id if category else None,
#             photo_path = await save_file(photoFile, PHOTO_DIR),
#             dob=dob,
#             gender=gender,
#             current_responsibility=currentResponsibility,
#             visa_required=True if visaRequired == "Yes" else False,
#             pranth_id=pranth.id if pranth else None,
#             country_id=country.id if country else None,
#             badge_id=badge_id 
#         )

#         db.add(participant)
#         await db.flush()

#         # =========================
#         # PASSPORT
#         # =========================
#         if selectedCountry != "Oman":
#             passport = models.PassportDetails(
#                 participant_id=participant.id,
#                 passport_number=encrypted_passport,
#                 passport_hash=passport_hash,
#                 date_of_issue=dateOfIssue,
#                 date_of_expiry=dateOfExpiry,
#                 place_of_issue=placeOfIssue,
#                 file_path=await save_file(passportFile, UPLOAD_DIR),
#             )
#             db.add(passport)

#         # =========================
#         # COMMIT
#         # =========================
#         await db.commit()

#         # =========================
#         # EMAIL
#         # =========================
#         background_tasks.add_task(
#             send_registration_email,
#             email_to=email,  # RAW email here
#             full_name=fullName,
#             password=raw_password
#         )

#         return {"message": "Registration successful"}

#     except HTTPException as e:
#         await db.rollback()
#         raise e

#     except Exception as e:
#         await db.rollback()
#         raise HTTPException(500, str(e))



# from pydantic import EmailStr, TypeAdapter
# from fastapi import HTTPException

# @app.post("/forgot-password")
# async def forgot_password(
#     payload: ForgotPasswordRequest,
#     background_tasks: BackgroundTasks,
#     db: AsyncSession = Depends(get_db)
# ):
#     # =========================
#     # ✅ EMAIL VALIDATION
#     # =========================
#     try:
#         TypeAdapter(EmailStr).validate_python(payload.email)
#     except Exception:
#         raise HTTPException(status_code=400, detail="Invalid email format")

#     # normalize email
#     email = payload.email.strip().lower()

#     # =========================
#     # 🔐 HASH LOOKUP
#     # =========================
#     email_hash = hash_for_search(email)

#     result = await db.execute(
#         select(models.User).where(models.User.email_hash == email_hash)
#     )
#     user = result.scalars().first()

#     # =========================
#     # 🛑 GENERIC RESPONSE (SECURITY)
#     # =========================
#     if not user:
#         return {"message": "If the email exists, a reset link has been sent"}

#     # =========================
#     # 🔐 CREATE TOKEN
#     # =========================
#     token = create_reset_token(email)

#     reset_link = f"http://localhost:3000/reset-password?token={token}"

#     # =========================
#     # 🔓 DECRYPT EMAIL
#     # =========================
#     email_to = decrypt_data(user.email)

#     # =========================
#     # 📧 SEND EMAIL (SAFE)
#     # =========================
#     try:
#         background_tasks.add_task(
#             send_recovery_email,
#             email_to=email_to,
#             full_name=user.full_name,
#             reset_link=reset_link
#         )
#     except Exception as e:
#         print("Email queue error:", e)

#     return {"message": "If the email exists, a reset link has been sent"}

# from fastapi import HTTPException
# from pydantic import TypeAdapter, EmailStr

# @app.post("/reset-password")
# async def reset_password(
#     payload: ResetPasswordRequest,
#     db: AsyncSession = Depends(get_db)
# ):
#     try:
#         # =========================
#         # 🔐 VERIFY TOKEN
#         # =========================
#         payload_data = verify_token(payload.token)

#         if not payload_data or payload_data.get("type") != "reset":
#             raise HTTPException(status_code=400, detail="Invalid or expired token")

#         email = payload_data.get("sub")

#         if not email:
#             raise HTTPException(status_code=400, detail="Invalid token data")

#         # =========================
#         # ✅ VALIDATE EMAIL
#         # =========================
#         try:
#             TypeAdapter(EmailStr).validate_python(email)
#         except Exception:
#             raise HTTPException(status_code=400, detail="Invalid email in token")

#         # =========================
#         # 🔍 FIND USER
#         # =========================
#         email_hash = hash_for_search(email)

#         result = await db.execute(
#             select(models.User).where(models.User.email_hash == email_hash)
#         )
#         user = result.scalars().first()

#         if not user:
#             raise HTTPException(status_code=404, detail="User not found")

#         # =========================
#         # 🔐 PASSWORD VALIDATION
#         # =========================
#         if len(payload.new_password) < 6:
#             raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

#         # OPTIONAL: stronger validation
#         # if not re.match(r"^(?=.*[A-Za-z])(?=.*\d).{6,}$", payload.new_password):
#         #     raise HTTPException(400, "Password must contain letters and numbers")

#         # =========================
#         # 🔐 HASH & UPDATE PASSWORD
#         # =========================
#         user.password = hash_password(payload.new_password)

#         await db.commit()

#         return {"message": "Password reset successful"}

#     except HTTPException as e:
#         raise e

#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))

# @app.get("/me")
# async def get_me(user_data: dict = Depends(get_current_user)):
#     return {
#         "id": int(user_data.get("sub")),
#         "name": user_data.get("name"),
#         "role": user_data.get("role")
#     }

# @app.on_event("startup")
# async def startup():
#     print("🔥 STARTUP STARTED")

#     async with engine.begin() as conn:
#         await conn.run_sync(Base.metadata.create_all)

#     print("✅ TABLES CREATED")

#     await seed_master_data()

#     print("✅ SEED DONE")


# @app.get("/")
# async def root():
#     return {"message": "Server is running 🚀"}




# //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////







import asyncio

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
from seed import seed_master_data
from routers import auth, participant, volunteer, team_lead, team_member

app = FastAPI()

origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# routers
app.include_router(auth.router)
app.include_router(participant.router)
app.include_router(volunteer.router)
app.include_router(admin.router)
app.include_router(team_lead.router)
app.include_router(team_member.router)


@app.on_event("startup")
async def startup():
    print("🔥 STARTUP STARTED")

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print("✅ TABLES CREATED")

    # run seed in background
    asyncio.create_task(seed_master_data())

    print("🚀 Server started (seeding in background)")


@app.get("/")
async def root():
    return {"message": "Server running 🚀"}


from fastapi.staticfiles import StaticFiles
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")