from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.vehicle import VehicleCreate, VehicleOut
from app.crud.vehicle import create_vehicle, get_vehicles, get_vehicle_by_registration
from app.core.deps import get_current_user

router = APIRouter()

@router.get("/", response_model=list[VehicleOut])
def list_vehicles(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return get_vehicles(db)

@router.post("/", response_model=VehicleOut)
def add_vehicle(vehicle_in: VehicleCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    if get_vehicle_by_registration(db, vehicle_in.registration_number):
        raise HTTPException(status_code=400, detail="Vehicle already registered")
    return create_vehicle(db, **vehicle_in.model_dump())