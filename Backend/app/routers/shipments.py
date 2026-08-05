from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.schemas.shipment import (
    ShipmentCreate, ShipmentUpdate, ShipmentStatusUpdate, ShipmentResponse
)
from app.crud.shipment import (
    create_shipment, get_shipments, get_shipment_by_id,
    update_shipment, update_shipment_status, delete_shipment,
    get_shipment_history, get_shipment_alerts
)

router = APIRouter(prefix="/shipments", tags=["shipments"])

@router.post("", response_model=ShipmentResponse, status_code=status.HTTP_201_CREATED)
def create_new_shipment(
    shipment_in: ShipmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Drivers cannot create shipments."
        )
    return create_shipment(db, shipment_in)

@router.get("", response_model=List[ShipmentResponse])
def list_shipments(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    shipments = get_shipments(db, user=current_user, skip=skip, limit=limit)
    return shipments

@router.get("/history", response_model=List[ShipmentResponse])
def fetch_shipment_history(
    customer_name: Optional[str] = Query(None),
    vehicle_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_shipment_history(db, customer_name=customer_name, vehicle_id=vehicle_id)

@router.get("/alerts", response_model=List[ShipmentResponse])
def fetch_shipment_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_shipment_alerts(db)

@router.get("/{shipment_id}", response_model=ShipmentResponse)
def get_shipment_details(
    shipment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    shipment = get_shipment_by_id(db, shipment_id)
    if not shipment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shipment not found")
    return shipment

@router.put("/{shipment_id}", response_model=ShipmentResponse)
def update_shipment_details(
    shipment_id: str,
    shipment_in: ShipmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Drivers cannot edit shipment details.")
    shipment = update_shipment(db, shipment_id, shipment_in, updated_by_email=current_user.email)
    if not shipment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shipment not found")
    return shipment

@router.patch("/{shipment_id}/status", response_model=ShipmentResponse)
def update_shipment_status_stage(
    shipment_id: str,
    status_in: ShipmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    shipment = update_shipment_status(db, shipment_id, status_in, updated_by_email=current_user.email)
    if not shipment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shipment not found")
    return shipment

@router.post("/{shipment_id}/cancel", response_model=ShipmentResponse)
def cancel_shipment(
    shipment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Drivers cannot cancel shipments.")
    shipment = update_shipment_status(db, shipment_id, ShipmentStatusUpdate(status="Cancelled", note="Cancelled by dispatcher"), updated_by_email=current_user.email)
    if not shipment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shipment not found")
    return shipment

@router.delete("/{shipment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shipment_endpoint(
    shipment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only Admins or Fleet Managers can delete shipments.")
    success = delete_shipment(db, shipment_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shipment not found")
    return None
