import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.models.user import User, RoleEnum
from app.models.shipment import Shipment
from app.models.trip import Trip


# ─── Vehicles ─────────────────────────────────────────────────────────────────

def get_all_vehicles(db: Session) -> List[Vehicle]:
    return db.query(Vehicle).order_by(Vehicle.created_at.desc()).all()

def get_vehicle_by_id(db: Session, vehicle_id: str) -> Optional[Vehicle]:
    return db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_id).first()

def create_vehicle(db: Session, license_plate: str, make_model: str,
                   vehicle_type: str = "Truck", capacity_kg: float = 5000.0) -> Vehicle:
    v = Vehicle(
        vehicle_id=str(uuid.uuid4()),
        license_plate=license_plate,
        make_model=make_model,
        vehicle_type=vehicle_type,
        capacity_kg=capacity_kg,
        status="Available",
    )
    db.add(v)
    db.commit()
    db.refresh(v)
    return v

def update_vehicle(db: Session, vehicle_id: str, data: dict) -> Optional[Vehicle]:
    v = get_vehicle_by_id(db, vehicle_id)
    if not v:
        return None
    for k, val in data.items():
        if hasattr(v, k) and val is not None:
            setattr(v, k, val)
    db.commit()
    db.refresh(v)
    return v

def delete_vehicle(db: Session, vehicle_id: str) -> bool:
    v = get_vehicle_by_id(db, vehicle_id)
    if not v:
        return False
    db.delete(v)
    db.commit()
    return True


# ─── Drivers ──────────────────────────────────────────────────────────────────

def get_all_drivers(db: Session) -> List[Driver]:
    return db.query(Driver).order_by(Driver.created_at.desc()).all()

def get_driver_by_id(db: Session, driver_id: str) -> Optional[Driver]:
    return db.query(Driver).filter(Driver.driver_id == driver_id).first()

def create_driver(db: Session, user_id: str, license_number: str) -> Driver:
    d = Driver(
        driver_id=str(uuid.uuid4()),
        user_id=user_id,
        license_number=license_number,
        status="Available",
    )
    db.add(d)
    db.commit()
    db.refresh(d)
    return d

def update_driver_status(db: Session, driver_id: str, status: str) -> Optional[Driver]:
    d = get_driver_by_id(db, driver_id)
    if not d:
        return None
    d.status = status
    db.commit()
    db.refresh(d)
    return d

def delete_driver(db: Session, driver_id: str) -> bool:
    d = get_driver_by_id(db, driver_id)
    if not d:
        return False
    db.delete(d)
    db.commit()
    return True


# ─── Users (for driver assignment lookup) ─────────────────────────────────────

def get_all_users(db: Session) -> List[User]:
    return db.query(User).order_by(User.created_at.desc()).all()


# ─── Shipment history cleanup ─────────────────────────────────────────────────

def delete_completed_shipments(db: Session) -> int:
    """Delete all shipments with status Delivered or Cancelled. Returns count deleted."""
    shipments = db.query(Shipment).filter(
        Shipment.status.in_(["Delivered", "Cancelled"])
    ).all()
    count = len(shipments)
    for s in shipments:
        db.query(Trip).filter(Trip.shipment_id == s.shipment_id).delete(synchronize_session=False)
        db.delete(s)
    db.commit()
    return count

def delete_shipment_by_id(db: Session, shipment_id: str) -> bool:
    s = db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()
    if not s:
        return False
    db.query(Trip).filter(Trip.shipment_id == shipment_id).delete(synchronize_session=False)
    db.delete(s)
    db.commit()
    return True
