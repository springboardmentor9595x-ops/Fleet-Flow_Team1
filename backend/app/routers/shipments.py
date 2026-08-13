from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.schemas.shipment import ShipmentCreate, ShipmentOut, AssignShipment
from app.crud import shipment as crud
from app.core.deps import get_current_user

router = APIRouter()

@router.get("/", response_model=list[ShipmentOut])
def list_shipments(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return crud.get_shipments(db)

@router.post("/", response_model=ShipmentOut)
def add_shipment(shipment_in: ShipmentCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return crud.create_shipment(db, **shipment_in.model_dump())

@router.post("/{shipment_id}/assign", response_model=ShipmentOut)
def assign(shipment_id: UUID, data: AssignShipment, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    shipment = crud.get_shipment(db, shipment_id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == data.registration_number).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    driver = db.query(Driver).filter(Driver.license_number == data.license_number).first()
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    try:
        return crud.assign_shipment(db, shipment, vehicle.vehicle_id, driver.driver_id)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DEBUG: {type(e).__name__}: {e}")

@router.post("/{shipment_id}/status", response_model=ShipmentOut)
def change_status(shipment_id: UUID, status: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    shipment = crud.get_shipment(db, shipment_id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    if status not in ["Pending", "Assigned", "In Transit", "Delivered"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    try:
        return crud.update_status(db, shipment, status)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DEBUG: {type(e).__name__}: {e}")