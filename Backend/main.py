import asyncio

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from database import engine, Base
from seed import seed_master_data
from utils.setup_uploads import setup_uploads
from routers import auth, participant, volunteer, accompanying, visa_team_lead, visa_team_member, admin, showflow, updates

app = FastAPI()

#origins = [
#    "http://localhost:3000",
#    "http://localhost:5173",
#    "http://127.0.0.1:5173",
#]

#app.add_middleware(
#    CORSMiddleware,
#    allow_origins=origins,
#    allow_credentials=True,
#    allow_methods=["*"],
#    allow_headers=["*"],
#)

origins = [
    "https://arps2026.org",
    "https://www.arps2026.org",
    "http://localhost:5173", # For local dev
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#routers
app.include_router(auth.router)
app.include_router(participant.router)
app.include_router(volunteer.router)
app.include_router(admin.router)
app.include_router(visa_team_lead.router)
app.include_router(visa_team_member.router)
app.include_router(accompanying.router)
app.include_router(showflow.router)
app.include_router(updates.router)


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

setup_uploads()

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")