from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.schemas.fuel import FuelRecordCreate, FuelRecordUpdate, FuelRecordResponse, FuelEfficiencySummary
from app.crud.fuel import (
    create_fuel_record, list_fuel_records, get_fuel_record_by_id,
    update_fuel_record, delete_fuel_record, get_fleet_fuel_efficiency_analytics
)

router = APIRouter(prefix="/fuel", tags=["fuel"])


def format_fuel_response(db: Session, f) -> FuelRecordResponse:
    v = db.query(Vehicle).filter(Vehicle.vehicle_id == f.vehicle_id).first()
    driver_name = None
    if f.driver_id:
        d = db.query(Driver).filter(Driver.driver_id == f.driver_id).first()
        if d:
            u = db.query(User).filter(User.user_id == d.user_id).first()
            if u:
                driver_name = u.full_name

    return FuelRecordResponse(
        fuel_id=f.fuel_id,
        vehicle_id=f.vehicle_id,
        driver_id=f.driver_id,
        fuel_amount_liters=f.fuel_amount_liters,
        fuel_cost=f.fuel_cost,
        cost_per_liter=f.cost_per_liter,
        odometer_reading=f.odometer_reading,
        refill_date=f.refill_date,
        fuel_station=f.fuel_station,
        notes=f.notes,
        created_at=f.created_at,
        vehicle_license_plate=v.license_plate if v else None,
        driver_name=driver_name
    )


@router.get("", response_model=List[FuelRecordResponse])
def get_fuel_records(
    vehicle_id: Optional[str] = None,
    driver_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Dispatcher:
        raise HTTPException(status_code=403, detail="Dispatchers do not have access to fuel logs.")
    
    if current_user.role == RoleEnum.Driver:
        d = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
        if not d:
            return []
        driver_id = d.driver_id

    records = list_fuel_records(db, vehicle_id=vehicle_id, driver_id=driver_id)
    return [format_fuel_response(db, r) for r in records]


@router.post("", response_model=FuelRecordResponse, status_code=201)
def log_fuel_refill(
    f_in: FuelRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Dispatcher:
        raise HTTPException(status_code=403, detail="Dispatchers cannot log fuel records.")
    
    if current_user.role == RoleEnum.Driver:
        d = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
        if not d or d.assigned_vehicle_id != f_in.vehicle_id:
            raise HTTPException(status_code=403, detail="Drivers can only log fuel for their assigned vehicle.")
        f_in.driver_id = d.driver_id

    record = create_fuel_record(db, f_in)
    return format_fuel_response(db, record)


@router.get("/analytics/efficiency", response_model=List[FuelEfficiencySummary])
def get_fuel_efficiency_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can view fuel analytics.")
    return get_fleet_fuel_efficiency_analytics(db)


@router.delete("/{fuel_id}", status_code=204)
def remove_fuel_record(
    fuel_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can delete fuel records.")
    if not delete_fuel_record(db, fuel_id):
        raise HTTPException(status_code=404, detail="Fuel record not found")
    return None
