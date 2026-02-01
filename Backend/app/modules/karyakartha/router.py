from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.modules.karyakartha.schemas import KaryakarthaCreate
from app.modules.karyakartha.service import create_karyakartha

router = APIRouter(
    prefix="/karyakartha",
    tags=["Karyakartha"]
)

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_karyakartha(
    data: KaryakarthaCreate,
    db: Session = Depends(get_db)
):
    karyakartha = create_karyakartha(db, data)
    return {
        "message": "Karyakartha registered successfully",
        "karyakartha_id": karyakartha.id
    }


from app.core.dependencies import require_role

@router.get("/dashboard")
def karyakartha_dashboard(current=Depends(require_role("karyakartha"))):
    return {
        "message": "Welcome Karyakartha",
        "user_id": current["user"].id
    }
