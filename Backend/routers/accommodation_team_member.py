import models

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import  func ,select
from utils.dependencies import get_current_user
from utils.file_handler import save_file
from collections import defaultdict
from pathlib import Path
from typing import Optional
from database import get_db
from routers.participant import validate_file

router = APIRouter(prefix="/accommodation-member", tags=["Accommodation Team Member"])

