from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.modules.registration.schemas import ParticipantCreate
from app.modules.registration.service import create_participant

router = APIRouter(
    prefix="/participants",
    tags=["Participants"]
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def register_participant(
    data: ParticipantCreate,
    db: Session = Depends(get_db)
):
    try:
        participant = create_participant(db, data)
        return {
            "message": "Participant registered successfully",
            "participant_id": participant.id
        }
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
from app.core.dependencies import require_role

@router.get("/me")
def participant_profile(current=Depends(require_role("participant"))):
    return {
        "message": "Welcome Participant",
        "user_id": current["user"].id
    }
