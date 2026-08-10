from datetime import datetime
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from app.models.gps_tracking import GPSTracking
from app.models.vehicle import Vehicle
from app.models.trip import Trip
from app.models.shipment import Shipment
from app.schemas.gps import GPSPing
from app.services.routing_service import haversine_distance
from app.crud.shipment import add_status_history_log

def record_gps_ping(db: Session, ping: GPSPing) -> Tuple[GPSTracking, Optional[dict]]:
    """
    Saves incoming GPS ping, updates vehicle's current location,
    and checks if vehicle entered destination geofence (within 0.5km).
    Returns (db_record, geofence_event_dict_or_none)
    """
    rec_time = ping.recorded_time or datetime.utcnow()
    db_ping = GPSTracking(
        vehicle_id=ping.vehicle_id,
        latitude=ping.latitude,
        longitude=ping.longitude,
        speed=ping.speed or 0.0,
        recorded_time=rec_time
    )
    db.add(db_ping)

    # Update Vehicle current coordinates
    vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == ping.vehicle_id).first()
    if vehicle:
        vehicle.current_lat = ping.latitude
        vehicle.current_lng = ping.longitude

    db.commit()
    db.refresh(db_ping)

    # Check active trip and geofence arrival
    geofence_event = None
    active_trip = db.query(Trip).filter(
        Trip.vehicle_id == ping.vehicle_id,
        Trip.status == "In Transit"
    ).first()

    if active_trip and active_trip.destination_lat and active_trip.destination_lng:
        dist_to_dest = haversine_distance(
            ping.latitude, ping.longitude,
            active_trip.destination_lat, active_trip.destination_lng
        )
        # Geofence threshold: 0.5 km (500 meters)
        if dist_to_dest <= 0.5:
            geofence_event = {
                "event": "GEOFENCE_ENTER",
                "vehicle_id": ping.vehicle_id,
                "trip_id": active_trip.trip_id,
                "shipment_id": active_trip.shipment_id,
                "message": f"🚚 Vehicle arrived at specified delivery area: {active_trip.destination} ({dist_to_dest*1000:.0f}m from zone center)",
                "distance_km": round(dist_to_dest, 3)
            }
            # Automatically update shipment status to Delivered on area arrival
            shipment = db.query(Shipment).filter(Shipment.shipment_id == active_trip.shipment_id).first()
            if shipment and shipment.status != "Delivered":
                shipment.status = "Delivered"
                shipment.actual_delivery_time = datetime.utcnow()
                add_status_history_log(shipment, "Delivered", note=f"Automated Delivery: Vehicle reached specified area '{active_trip.destination}'")
                active_trip.status = "Completed"
                active_trip.end_time = datetime.utcnow()
                db.commit()

    return db_ping, geofence_event

def get_latest_vehicle_location(db: Session, vehicle_id: str) -> Optional[GPSTracking]:
    return db.query(GPSTracking).filter(GPSTracking.vehicle_id == vehicle_id).order_by(GPSTracking.recorded_time.desc()).first()

def get_vehicle_location_history(db: Session, vehicle_id: str, limit: int = 100) -> List[GPSTracking]:
    return db.query(GPSTracking).filter(GPSTracking.vehicle_id == vehicle_id).order_by(GPSTracking.recorded_time.desc()).limit(limit).all()
