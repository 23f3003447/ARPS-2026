from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.modules.auth.schemas import LoginRequest
from app.modules.auth.service import login_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
def login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db)
):
    return login_user(data.email, data.password, db, response)


@router.post("/logout")
def logout(response: Response, current=Depends(get_current_user)):
    response.delete_cookie("session")
    return {"message": "Logged out successfully"}


# ✅ NEW: /me route
@router.get("/me")
def get_me(current=Depends(get_current_user)):
    user = current["user"]
    role = current["role"]

    return {
        "id": user.id,
        "role": role,
        "full_name": user.full_name,
        "email": user.email
    }
