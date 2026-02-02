from fastapi import FastAPI, Depends, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import date
from typing import Optional

from database import engine, Base, get_db
import models

app = FastAPI()

# Enable CORS for your React App
origins = ["http://localhost:3000", "http://localhost:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create Database Tables on Startup
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

@app.post("/register")
async def register_user(
    # Personal
    fullName: str = Form(...),
    dob: date = Form(...),
    gender: str = Form(...),
    age: int = Form(...),
    email: str = Form(...),
    
    # Contact
    mobileCode: str = Form(...),
    mobileNumber: str = Form(...),
    whatsappCode: Optional[str] = Form(None),
    whatsappNumber: Optional[str] = Form(None),
    
    # Region
    sibirarthiCategory: str = Form(...),
    selectedPranth: str = Form(...),
    selectedCountry: str = Form(...),
    currentResponsibility: Optional[str] = Form(None),
    
    # Passport
    passportNumber: str = Form(...),
    dateOfIssue: Optional[date] = Form(None),
    dateOfExpiry: Optional[date] = Form(None),
    placeOfIssue: Optional[str] = Form(None),
    visaRequired: str = Form("No"),
    
    # Database Session
    db: AsyncSession = Depends(get_db)
):
    try:
        # 1. Check for duplicate Email
        q_email = await db.execute(select(models.Registration).where(models.Registration.email == email))
        if q_email.scalars().first():
            raise HTTPException(status_code=400, detail="Email already registered")

        # 2. Check for duplicate Passport
        q_passport = await db.execute(select(models.Registration).where(models.Registration.passport_number == passportNumber))
        if q_passport.scalars().first():
            raise HTTPException(status_code=400, detail="Passport number already registered")

        # 3. Create Record
        new_registration = models.Registration(
            full_name=fullName,
            dob=dob,
            gender=gender,
            age=age,
            email=email,
            mobile_code=mobileCode,
            mobile_number=mobileNumber,
            whatsapp_code=whatsappCode,
            whatsapp_number=whatsappNumber,
            sibirarthi_category=sibirarthiCategory,
            selected_pranth=selectedPranth,
            selected_country=selectedCountry,
            current_responsibility=currentResponsibility,
            passport_number=passportNumber,
            date_of_issue=dateOfIssue,
            date_of_expiry=dateOfExpiry,
            place_of_issue=placeOfIssue,
            visa_required=visaRequired
        )

        db.add(new_registration)
        await db.commit()
        await db.refresh(new_registration)

        return {"status": "success", "message": "Registration successful", "id": new_registration.id}

    except HTTPException as he:
        raise he
    except Exception as e:
        await db.rollback()
        print(f"Server Error: {e}") # Log error to console
        raise HTTPException(status_code=500, detail="Internal Server Error")

@app.get("/registrations")
async def get_registrations(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(models.Registration))
    registrations = result.scalars().all()
    return registrations