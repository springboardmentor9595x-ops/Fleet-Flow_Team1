from datetime import datetime
from sqlalchemy.orm import Session
from app.models.shipment import Shipment

def create_shipment(db: Session, customer_name, origin, destination):
    shipment = Shipment(customer_name=customer_name, origin=origin, destination=destination)
    db.add(shipment)
    db.commit()
    db.refresh(shipment)
    return shipment

def get_shipments(db: Session):
    return db.query(Shipment).all()

def get_shipment(db: Session, shipment_id):
    return db.query(Shipment).filter(Shipment.shipment_id == shipment_id).first()

def assign_shipment(db: Session, shipment, vehicle_id, driver_id):
    shipment.vehicle_id = vehicle_id
    shipment.driver_id = driver_id
    shipment.status = "Assigned"
    db.commit()
    db.refresh(shipment)
    return shipment

def update_status(db: Session, shipment, status: str):
    shipment.status = status
    if status == "Delivered":
        shipment.delivered_at = datetime.utcnow()
    db.commit()
    db.refresh(shipment)
    return shipment