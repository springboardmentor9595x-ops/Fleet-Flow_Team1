import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey
from app.database import Base

class GPSTracking(Base):
    __tablename__ = "gps_tracking"

    tracking_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    speed = Column(Float, nullable=False, default=0.0)  # speed in km/h or mph
    recorded_time = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
