import math
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.vehicle import Vehicle
from app.schemas.gps import GPSCreate, GPSOut
from app.crud import gps as crud
from app.core.deps import get_current_user

router = APIRouter()

def get_vehicle_or_404(db, registration_number):
    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == registration_number).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

@router.post("/", response_model=GPSOut)
def record_location(data: GPSCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    vehicle = get_vehicle_or_404(db, data.registration_number)
    return crud.create_gps(db, vehicle.vehicle_id, data.latitude, data.longitude, data.speed)

@router.get("/{registration_number}/latest", response_model=GPSOut)
def latest(registration_number: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    vehicle = get_vehicle_or_404(db, registration_number)
    point = crud.get_latest(db, vehicle.vehicle_id)
    if not point:
        raise HTTPException(status_code=404, detail="No GPS data yet")
    return point

@router.get("/{registration_number}/history", response_model=list[GPSOut])
def history(registration_number: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    vehicle = get_vehicle_or_404(db, registration_number)
    return crud.get_history(db, vehicle.vehicle_id)

@router.get("/{registration_number}/eta")
def eta(registration_number: str, dest_lat: float, dest_lon: float, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    vehicle = get_vehicle_or_404(db, registration_number)
    point = crud.get_latest(db, vehicle.vehicle_id)
    if not point:
        raise HTTPException(status_code=404, detail="No GPS data yet")
    distance = haversine(point.latitude, point.longitude, dest_lat, dest_lon)
    speed = point.speed if point.speed > 0 else 50
    minutes = int((distance / speed) * 60)
    arrival = datetime.utcnow() + timedelta(minutes=minutes)
    return {
        "registration_number": registration_number,
        "distance_km": round(distance, 1),
        "speed_kmh": speed,
        "eta_minutes": minutes,
        "estimated_arrival": arrival.isoformat()
    }