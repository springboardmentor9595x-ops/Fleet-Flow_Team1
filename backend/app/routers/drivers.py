from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.driver import DriverCreate, DriverOut
from app.crud.driver import create_driver, get_drivers, get_driver_by_license
from app.core.deps import get_current_user

router = APIRouter()

@router.get("/", response_model=list[DriverOut])
def list_drivers(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return get_drivers(db)

@router.post("/", response_model=DriverOut)
def add_driver(driver_in: DriverCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    if get_driver_by_license(db, driver_in.license_number):
        raise HTTPException(status_code=400, detail="Driver already registered")
    return create_driver(db, **driver_in.model_dump())