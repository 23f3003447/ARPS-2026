import os

from routers import admin
from database import engine, Base, get_db
from fastapi.middleware.cors import CORSMiddleware
import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
from seed import seed_master_data
from routers import auth, participant, volunteer, team_member, accompanying, visa_team_lead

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
app.include_router(visa_team_lead.router)
app.include_router(team_member.router)
app.include_router(accompanying.router)


@app.on_event("startup")
async def startup():
    print("🔥 STARTUP STARTED")

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print("✅ TABLES CREATED")

    # run seed in background
    asyncio.create_task(seed_master_data())

    print("🚀 Server started (seeding in background)")

os.makedirs("uploads/participant/passports", exist_ok=True)
os.makedirs("uploads/participant/photos", exist_ok=True)
os.makedirs("uploads/participant/visas", exist_ok=True)
os.makedirs("uploads/volunteer/passports", exist_ok=True)
os.makedirs("uploads/volunteer/photos", exist_ok=True)
os.makedirs("uploads/volunteer/visas", exist_ok=True)
os.makedirs("uploads/accompanying/passports", exist_ok=True)
os.makedirs("uploads/accompanying/photos", exist_ok=True)
os.makedirs("uploads/accompanying/visas", exist_ok=True)
@app.get("/")
async def root():
    return {"message": "Server running 🚀"}


from fastapi.staticfiles import StaticFiles
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")