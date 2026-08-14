from sqlalchemy.orm import Session
from app.models.gps_tracking import GPSTracking

def create_gps(db: Session, vehicle_id, latitude, longitude, speed):
    point = GPSTracking(vehicle_id=vehicle_id, latitude=latitude, longitude=longitude, speed=speed)
    db.add(point)
    db.commit()
    db.refresh(point)
    return point

def get_latest(db: Session, vehicle_id):
    return db.query(GPSTracking).filter(GPSTracking.vehicle_id == vehicle_id).order_by(GPSTracking.recorded_at.desc()).first()

def get_history(db: Session, vehicle_id):
    return db.query(GPSTracking).filter(GPSTracking.vehicle_id == vehicle_id).order_by(GPSTracking.recorded_at.asc()).all()