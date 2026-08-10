from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.schemas.admin import (
    VehicleCreate, VehicleUpdate, VehicleResponse,
    DriverCreate, DriverStatusUpdate, DriverResponse,
    UserSummary, DeleteResult,
)
from app.crud.admin import (
    get_all_vehicles, get_vehicle_by_id, create_vehicle, update_vehicle, delete_vehicle,
    get_all_drivers, get_driver_by_id, create_driver, update_driver_status, delete_driver,
    get_all_users,
    delete_completed_shipments, delete_shipment_by_id,
)

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


def require_admin_or_fleet(current_user: User):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Fleet Manager can access this endpoint."
        )


# ─── Vehicles ─────────────────────────────────────────────────────────────────

@router.get("/vehicles", response_model=List[VehicleResponse])
def list_vehicles(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    return get_all_vehicles(db)


@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def add_vehicle(
    vehicle_in: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    return create_vehicle(
        db,
        license_plate=vehicle_in.license_plate,
        make_model=vehicle_in.make_model,
        vehicle_type=vehicle_in.vehicle_type,
        capacity_kg=vehicle_in.capacity_kg,
    )


@router.put("/vehicles/{vehicle_id}", response_model=VehicleResponse)
def edit_vehicle(
    vehicle_id: str,
    vehicle_in: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    v = update_vehicle(db, vehicle_id, vehicle_in.model_dump(exclude_unset=True))
    if not v:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return v


@router.delete("/vehicles/{vehicle_id}", status_code=204)
def remove_vehicle(
    vehicle_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != RoleEnum.Admin:
        raise HTTPException(status_code=403, detail="Only Admin can delete vehicles.")
    if not delete_vehicle(db, vehicle_id):
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return None


# ─── Drivers ──────────────────────────────────────────────────────────────────

@router.get("/drivers", response_model=List[DriverResponse])
def list_drivers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    return get_all_drivers(db)


@router.post("/drivers", response_model=DriverResponse, status_code=201)
def assign_driver(
    driver_in: DriverCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    return create_driver(db, user_id=driver_in.user_id, license_number=driver_in.license_number)


@router.patch("/drivers/{driver_id}/status", response_model=DriverResponse)
def set_driver_status(
    driver_id: str,
    status_in: DriverStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    d = update_driver_status(db, driver_id, status_in.status)
    if not d:
        raise HTTPException(status_code=404, detail="Driver not found")
    return d


@router.delete("/drivers/{driver_id}", status_code=204)
def remove_driver(
    driver_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != RoleEnum.Admin:
        raise HTTPException(status_code=403, detail="Only Admin can delete drivers.")
    if not delete_driver(db, driver_id):
        raise HTTPException(status_code=404, detail="Driver not found")
    return None


# ─── Users listing (for driver assignment dropdown) ───────────────────────────

@router.get("/users", response_model=List[UserSummary])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_admin_or_fleet(current_user)
    return get_all_users(db)


# ─── Shipment history cleanup ─────────────────────────────────────────────────

@router.delete("/shipments/history", response_model=DeleteResult)
def purge_completed_shipments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete all Delivered and Cancelled shipments."""
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Access denied.")
    count = delete_completed_shipments(db)
    return DeleteResult(deleted_count=count, message=f"Purged {count} completed/cancelled shipment records.")


@router.delete("/shipments/{shipment_id}", status_code=204)
def delete_single_shipment(
    shipment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Access denied.")
    if not delete_shipment_by_id(db, shipment_id):
        raise HTTPException(status_code=404, detail="Shipment not found")
    return None
