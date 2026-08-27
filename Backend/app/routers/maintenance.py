from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.schemas.maintenance import MaintenanceCreate, MaintenanceUpdate, MaintenanceResponse
from app.crud.maintenance import (
    create_maintenance, get_maintenance_by_id, list_maintenance,
    update_maintenance, delete_maintenance, get_upcoming_and_overdue_maintenance
)

router = APIRouter(prefix="/maintenance", tags=["maintenance"])


def format_maintenance_response(db: Session, m) -> MaintenanceResponse:
    v = db.query(Vehicle).filter(Vehicle.vehicle_id == m.vehicle_id).first()
    from datetime import date, timedelta
    today = date.today()
    is_overdue = m.next_service_date < today and m.status != "Completed"
    is_upcoming = today <= m.next_service_date <= (today + timedelta(days=7)) and m.status != "Completed"

    return MaintenanceResponse(
        maintenance_id=m.maintenance_id,
        vehicle_id=m.vehicle_id,
        maintenance_type=m.maintenance_type,
        service_date=m.service_date,
        next_service_date=m.next_service_date,
        cost=m.cost,
        status=m.status,
        remarks=m.remarks,
        performed_by=m.performed_by,
        created_at=m.created_at,
        updated_at=m.updated_at,
        vehicle_license_plate=v.license_plate if v else None,
        vehicle_make_model=v.make_model if v else None,
        is_overdue=is_overdue,
        is_upcoming_7_days=is_upcoming
    )


@router.get("", response_model=List[MaintenanceResponse])
def get_all_maintenance(
    vehicle_id: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Driver can only see maintenance for their own vehicle
    if current_user.role == RoleEnum.Driver:
        driver = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
        if not driver or not driver.assigned_vehicle_id:
            return []
        vehicle_id = driver.assigned_vehicle_id

    records = list_maintenance(db, vehicle_id=vehicle_id, status=status_filter)
    return [format_maintenance_response(db, r) for r in records]


@router.get("/alerts")
def get_maintenance_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager, RoleEnum.Dispatcher]:
        raise HTTPException(status_code=403, detail="Access forbidden.")
    alerts = get_upcoming_and_overdue_maintenance(db)
    return {
        "overdue": [format_maintenance_response(db, r) for r in alerts["overdue"]],
        "upcoming": [format_maintenance_response(db, r) for r in alerts["upcoming"]],
        "total_alerts": len(alerts["overdue"]) + len(alerts["upcoming"])
    }


@router.get("/{maintenance_id}", response_model=MaintenanceResponse)
def get_single_maintenance(
    maintenance_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    m = get_maintenance_by_id(db, maintenance_id)
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return format_maintenance_response(db, m)


@router.post("", response_model=MaintenanceResponse, status_code=201)
def schedule_vehicle_maintenance(
    m_in: MaintenanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can schedule maintenance.")
    m = create_maintenance(db, m_in)
    return format_maintenance_response(db, m)


@router.put("/{maintenance_id}", response_model=MaintenanceResponse)
def update_vehicle_maintenance(
    maintenance_id: str,
    m_in: MaintenanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can update maintenance.")
    m = update_maintenance(db, maintenance_id, m_in.model_dump(exclude_unset=True))
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return format_maintenance_response(db, m)


@router.delete("/{maintenance_id}", status_code=204)
def remove_maintenance(
    maintenance_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can delete maintenance records.")
    if not delete_maintenance(db, maintenance_id):
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return None
