from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from schemas import ShowFlowRow
from utils.dependencies import get_current_user
from audit_utils import create_audit_log
import models

from database import get_db
from models import ShowFlow

router = APIRouter(tags=["ShowFlow"])

# =========================
# GET SHOW FLOW
# =========================

@router.get("/participant/showflow/{day}")
async def get_showflow(
    day: str,
    db: AsyncSession = Depends(get_db)
):

    if day not in ["day1", "day2"]:
        raise HTTPException(400, "Invalid day")

    result = await db.execute(
        select(ShowFlow)
        .where(ShowFlow.day == day)
        .order_by(ShowFlow.row_order.asc())
    )

    rows = result.scalars().all()

    data = []

    for row in rows:
        data.append({
            "id": row.id,
            "column1": row.column1,
            "column2": row.column2,
            "column3": row.column3,
            "column4": row.column4,
            "column5": row.column5,
        })

    return data


# =========================
# BULK UPDATE SHOW FLOW
# =========================

@router.post("/admin/showflow/create/{day}")
async def create_showflow_row(
    day: str,
    payload: ShowFlowRow,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        if day not in ["day1", "day2"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid day"
            )

        # LAST ORDER
        result = await db.execute(
            select(ShowFlow)
            .where(ShowFlow.day == day)
            .order_by(ShowFlow.row_order.desc())
        )

        last_row = result.scalars().first()

        next_order = (
            last_row.row_order + 1
            if last_row
            else 0
        )

        new_row = ShowFlow(
            day=day,

            column1=payload.column1,
            column2=payload.column2,
            column3=payload.column3,
            column4=payload.column4,
            column5=payload.column5,

            row_order=next_order
        )

        db.add(new_row)

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="CREATE",
            module="Samayasarini",
            description=f"Created new {day} Samayasarini row"
        )

        await db.commit()
        await db.refresh(new_row)

        return {
            "message": "Row created successfully",
            "id": new_row.id
        }

    except Exception as e:

        await db.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@router.put("/admin/showflow/update/{row_id}")
async def update_showflow_row(
    row_id: int,
    payload: ShowFlowRow,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        result = await db.execute(
            select(ShowFlow)
            .where(ShowFlow.id == row_id)
        )

        row = result.scalars().first()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Row not found"
            )

        row.column1 = payload.column1
        row.column2 = payload.column2
        row.column3 = payload.column3
        row.column4 = payload.column4
        row.column5 = payload.column5

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="UPDATE",
            module="Samayasarini",
            description=f"Updated Samayasarini row ID {row.id}"
        )

        await db.commit()

        return {
            "message": "Row updated successfully"
        }

    except HTTPException:
        raise

    except Exception as e:

        await db.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.delete("/admin/showflow/delete/{row_id}")
async def delete_showflow_row(
    row_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    try:

        result = await db.execute(
            select(ShowFlow)
            .where(ShowFlow.id == row_id)
        )

        row = result.scalars().first()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Row not found"
            )

        await db.delete(row)

        await create_audit_log(
            db=db,
            admin_user_id=current_user.id,
            action_type="DELETE",
            module="Samayasarini",
            description=f"Deleted Samayasarini row ID {row.id}"
        )

        await db.commit()

        return {
            "message": "Row deleted successfully"
        }

    except HTTPException:
        raise

    except Exception as e:

        await db.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    