import json
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.trip import Trip
from app.models.shipment import Shipment
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.schemas.trip import TripCreate
from app.crud.shipment import add_status_history_log
from app.services.routing_service import calculate_route_options, recompute_eta

def create_trip(db: Session, trip_in: TripCreate) -> Trip:
    # Fetch shipment coordinates if missing
    shipment = db.query(Shipment).filter(Shipment.shipment_id == trip_in.shipment_id).first()
    start_lat = trip_in.start_lat or (shipment.source_lat if shipment else 37.7749)
    start_lng = trip_in.start_lng or (shipment.source_lng if shipment else -122.4194)
    dest_lat = trip_in.destination_lat or (shipment.destination_lat if shipment else 34.0522)
    dest_lng = trip_in.destination_lng or (shipment.destination_lng if shipment else -118.2437)

    route_type = trip_in.route_type or "fastest"
    route_opts = calculate_route_options(start_lat, start_lng, dest_lat, dest_lng)
    selected_opt = route_opts.get(route_type, route_opts["fastest"])

    db_trip = Trip(
        vehicle_id=trip_in.vehicle_id,
        driver_id=trip_in.driver_id,
        shipment_id=trip_in.shipment_id,
        start_location=trip_in.start_location,
        destination=trip_in.destination,
        start_lat=start_lat,
        start_lng=start_lng,
        destination_lat=dest_lat,
        destination_lng=dest_lng,
        distance=selected_opt["distance_km"],
        estimated_duration=selected_opt["duration_minutes"],
        status="Scheduled",
        route_type=route_type,
        route_geometry=json.dumps(selected_opt["geometry"])
    )
    db.add(db_trip)

    # Link vehicle & driver to shipment
    if shipment:
        shipment.vehicle_id = trip_in.vehicle_id
        shipment.driver_id = trip_in.driver_id
        shipment.status = "Assigned"
        add_status_history_log(shipment, "Assigned", note=f"Assigned to Trip {db_trip.trip_id}")

    db.commit()
    db.refresh(db_trip)
    return db_trip

def get_trip_by_id(db: Session, trip_id: str) -> Optional[Trip]:
    return db.query(Trip).filter(Trip.trip_id == trip_id).first()

def get_trips(db: Session, skip: int = 0, limit: int = 100) -> List[Trip]:
    return db.query(Trip).order_by(Trip.created_at.desc()).offset(skip).limit(limit).all()

def start_trip(db: Session, trip_id: str) -> Optional[Trip]:
    trip = get_trip_by_id(db, trip_id)
    if not trip:
        return None

    trip.status = "In Transit"
    trip.start_time = datetime.utcnow()

    # Update Vehicle & Driver status to In Transit / On Duty
    vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == trip.vehicle_id).first()
    if vehicle:
        vehicle.status = "In Transit"

    driver = db.query(Driver).filter(Driver.driver_id == trip.driver_id).first()
    if driver:
        driver.status = "On Duty"

    # Update Shipment status
    shipment = db.query(Shipment).filter(Shipment.shipment_id == trip.shipment_id).first()
    if shipment:
        shipment.status = "In Transit"
        add_status_history_log(shipment, "In Transit", note=f"Trip {trip.trip_id} started")

    db.commit()
    db.refresh(trip)
    return trip

def end_trip(db: Session, trip_id: str) -> Optional[Trip]:
    trip = get_trip_by_id(db, trip_id)
    if not trip:
        return None

    trip.status = "Completed"
    trip.end_time = datetime.utcnow()

    # Free Vehicle & Driver
    vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == trip.vehicle_id).first()
    if vehicle:
        vehicle.status = "Available"

    driver = db.query(Driver).filter(Driver.driver_id == trip.driver_id).first()
    if driver:
        driver.status = "Available"

    # Update Shipment to Delivered
    shipment = db.query(Shipment).filter(Shipment.shipment_id == trip.shipment_id).first()
    if shipment:
        shipment.status = "Delivered"
        shipment.actual_delivery_time = datetime.utcnow()
        add_status_history_log(shipment, "Delivered", note=f"Trip {trip.trip_id} completed successfully")

    db.commit()
    db.refresh(trip)
    return trip

def recalculate_trip_route(db: Session, trip_id: str, new_route_type: Optional[str] = None) -> Optional[Trip]:
    trip = get_trip_by_id(db, trip_id)
    if not trip:
        return None

    route_type = new_route_type or trip.route_type or "fastest"
    route_opts = calculate_route_options(trip.start_lat, trip.start_lng, trip.destination_lat, trip.destination_lng)
    selected_opt = route_opts.get(route_type, route_opts["fastest"])

    trip.route_type = route_type
    trip.distance = selected_opt["distance_km"]
    trip.estimated_duration = selected_opt["duration_minutes"]
    trip.route_geometry = json.dumps(selected_opt["geometry"])

    db.commit()
    db.refresh(trip)
    return trip

def delete_trip(db: Session, trip_id: str) -> bool:
    trip = get_trip_by_id(db, trip_id)
    if not trip:
        return False
    db.delete(trip)
    db.commit()
    return True
