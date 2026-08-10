import json
import secrets
from datetime import datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.shipment import Shipment
from app.models.driver import Driver
from app.models.user import User, RoleEnum
from app.schemas.shipment import ShipmentCreate, ShipmentUpdate, ShipmentStatusUpdate

def generate_tracking_number() -> str:
    return f"TRK-{secrets.randbelow(899999) + 100000}"

def add_status_history_log(shipment: Shipment, new_status: str, note: Optional[str] = None, updated_by: Optional[str] = None):
    try:
        history = json.loads(shipment.status_history or "[]")
    except Exception:
        history = []
    
    history.append({
        "status": new_status,
        "timestamp": datetime.utcnow().isoformat(),
        "updated_by": updated_by or "System",
        "note": note or f"Status changed to {new_status}"
    })
    shipment.status_history = json.dumps(history)

from app.core.geocoder import geocode_location

def create_shipment(db: Session, shipment_in: ShipmentCreate) -> Shipment:
    tracking_num = shipment_in.tracking_number or generate_tracking_number()
    expected = shipment_in.expected_delivery_time or (datetime.utcnow() + timedelta(hours=24))

    # Geocode origin and destination if lat/lng not provided
    s_lat, s_lng = geocode_location(shipment_in.source, 37.7749, -122.4194) if not shipment_in.source_lat else (shipment_in.source_lat, shipment_in.source_lng)
    d_lat, d_lng = geocode_location(shipment_in.destination, 34.0522, -118.2437) if not shipment_in.destination_lat else (shipment_in.destination_lat, shipment_in.destination_lng)

    db_shipment = Shipment(
        tracking_number=tracking_num,
        source=shipment_in.source,
        destination=shipment_in.destination,
        source_lat=s_lat,
        source_lng=s_lng,
        destination_lat=d_lat,
        destination_lng=d_lng,
        customer_name=shipment_in.customer_name,
        shipment_weight=shipment_in.shipment_weight,
        vehicle_id=shipment_in.vehicle_id,
        driver_id=shipment_in.driver_id,
        status="Assigned" if (shipment_in.vehicle_id or shipment_in.driver_id) else "Created",
        expected_delivery_time=expected,
        status_history="[]"
    )
    initial_status = "Assigned" if (shipment_in.vehicle_id or shipment_in.driver_id) else "Created"
    add_status_history_log(db_shipment, initial_status, note="Shipment created in system")

    db.add(db_shipment)
    db.commit()
    db.refresh(db_shipment)
    return db_shipment

def get_shipment_by_id(db: Session, shipment_id: str) -> Optional[Shipment]:
    return db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()

def get_shipments(db: Session, user: User, skip: int = 0, limit: int = 100) -> List[Shipment]:
    query = db.query(Shipment)
    
    if user.role == RoleEnum.Driver:
        # Drivers only see shipments assigned to their driver profile
        driver = db.query(Driver).filter(Driver.user_id == user.user_id).first()
        if driver:
            query = query.filter(Shipment.driver_id == driver.driver_id)
        else:
            return []

    shipments = query.order_by(Shipment.created_at.desc()).offset(skip).limit(limit).all()
    # Dynamic coordinate auto-healing for any legacy default coordinates
    for s in shipments:
        if s.source_lat == 37.7749 or s.source_lat is None:
            s_lat, s_lng = geocode_location(s.source)
            d_lat, d_lng = geocode_location(s.destination)
            s.source_lat, s.source_lng = s_lat, s_lng
            s.destination_lat, s.destination_lng = d_lat, d_lng
            db.commit()
    return shipments

def update_shipment(db: Session, shipment_id: str, shipment_in: ShipmentUpdate, updated_by_email: Optional[str] = None) -> Optional[Shipment]:
    db_shipment = get_shipment_by_id(db, shipment_id)
    if not db_shipment:
        return None

    update_data = shipment_in.model_dump(exclude_unset=True)
    
    if "status" in update_data and update_data["status"] != db_shipment.status:
        add_status_history_log(db_shipment, update_data["status"], updated_by=updated_by_email)

    for field, value in update_data.items():
        setattr(db_shipment, field, value)

    # Re-geocode if source or destination changed
    if "source" in update_data:
        s_lat, s_lng = geocode_location(db_shipment.source)
        db_shipment.source_lat = s_lat
        db_shipment.source_lng = s_lng
    if "destination" in update_data:
        d_lat, d_lng = geocode_location(db_shipment.destination)
        db_shipment.destination_lat = d_lat
        db_shipment.destination_lng = d_lng

    # Auto-adjust status if vehicle/driver assigned
    if db_shipment.status == "Created" and (db_shipment.vehicle_id or db_shipment.driver_id):
        db_shipment.status = "Assigned"
        add_status_history_log(db_shipment, "Assigned", note="Vehicle or Driver assigned")

    db.commit()
    db.refresh(db_shipment)
    return db_shipment

def update_shipment_status(db: Session, shipment_id: str, status_in: ShipmentStatusUpdate, updated_by_email: Optional[str] = None) -> Optional[Shipment]:
    db_shipment = get_shipment_by_id(db, shipment_id)
    if not db_shipment:
        return None

    old_status = db_shipment.status
    db_shipment.status = status_in.status
    
    if status_in.status == "Delivered":
        db_shipment.actual_delivery_time = datetime.utcnow()

    add_status_history_log(
        db_shipment, 
        status_in.status, 
        note=status_in.note or f"Status changed from {old_status} to {status_in.status}", 
        updated_by=updated_by_email
    )

    db.commit()
    db.refresh(db_shipment)
    return db_shipment

def delete_shipment(db: Session, shipment_id: str) -> bool:
    db_shipment = get_shipment_by_id(db, shipment_id)
    if not db_shipment:
        return False
    from app.models.trip import Trip
    db.query(Trip).filter(Trip.shipment_id == shipment_id).delete(synchronize_session=False)
    db.delete(db_shipment)
    db.commit()
    return True

def get_shipment_history(db: Session, customer_name: Optional[str] = None, vehicle_id: Optional[str] = None) -> List[Shipment]:
    query = db.query(Shipment)
    if customer_name:
        query = query.filter(Shipment.customer_name.ilike(f"%{customer_name}%"))
    if vehicle_id:
        query = query.filter(Shipment.vehicle_id == vehicle_id)
    return query.order_by(Shipment.created_at.desc()).all()

def get_shipment_alerts(db: Session) -> List[Shipment]:
    """Flags shipments that are past or within 1 hour of expected delivery window and not delivered."""
    now = datetime.utcnow()
    alert_window = now + timedelta(hours=1)
    
    shipments = db.query(Shipment).filter(
        Shipment.status.notin_(["Delivered", "Cancelled"]),
        Shipment.expected_delivery_time != None,
        Shipment.expected_delivery_time <= alert_window
    ).all()

    # Automatically set Delayed status for shipments past expected delivery
    for s in shipments:
        if s.expected_delivery_time and s.expected_delivery_time < now and s.status != "Delayed":
            s.status = "Delayed"
            add_status_history_log(s, "Delayed", note="Delivery window expired - automated delay alert")
    db.commit()
    
    return shipments
