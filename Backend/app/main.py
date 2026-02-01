from fastapi import FastAPI
from app.core.database import engine, Base

from app.modules.registration.models import Participant
from app.modules.registration.router import router as participant_router
from app.modules.auth.router import router as auth_router
from app.modules.karyakartha.models import Karyakartha
from app.modules.karyakartha.router import router as karyakartha_router



app = FastAPI(
    title="ARPS Event Management Backend",
    version="1.0.0"
)
app.include_router(karyakartha_router)
app.include_router(auth_router)

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

app.include_router(participant_router)

@app.get("/health")
def health_check():
    return {"status": "ARPS Backend + DB Ready"}
