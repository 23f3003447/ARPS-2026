
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base

from seed import seed_master_data
from utils.setup_uploads import setup_uploads

from routers import (
    auth,
    participant,
    volunteer,
    accompanying,
    visa_team_lead,
    visa_team_member,
    admin,
    showflow,
    updates,
    master,
    master_data,
    private_files,
    visa_issues
)


app = FastAPI()


# ==========================================
# CORS CONFIGURATION
# ==========================================

origins = [

    "http://localhost:3000",

    "http://localhost:5173",

    "http://127.0.0.1:5173"
]


app.add_middleware(

    CORSMiddleware,

    allow_origins=origins,

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"]
)


# ==========================================
# REGISTER ROUTERS
# ==========================================

app.include_router(auth.router)

app.include_router(participant.router)

app.include_router(volunteer.router)

app.include_router(admin.router)

app.include_router(visa_team_lead.router)

app.include_router(visa_team_member.router)

app.include_router(accompanying.router)

app.include_router(showflow.router)

app.include_router(updates.router)

app.include_router(master.router)

app.include_router(master_data.router)

app.include_router(master_data.public_router)

app.include_router(private_files.router)

app.include_router(visa_issues.router)


# ==========================================
# APPLICATION STARTUP
# ==========================================

@app.on_event("startup")
async def startup():

    print("STARTUP STARTED")

    # INITIALIZE PRIVATE STORAGE

    setup_uploads()

    print("PRIVATE STORAGE INITIALIZED")

    # CREATE DATABASE TABLES

    async with engine.begin() as conn:

        await conn.run_sync(
            Base.metadata.create_all
        )

    print("DATABASE TABLES CREATED")

    # INITIALIZE MASTER DATA

    await seed_master_data()

    print("MASTER DATA INITIALIZED")

    print("SERVER STARTED SUCCESSFULLY")


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/")
async def root():

    return {
        "message": "Server running"
    }
