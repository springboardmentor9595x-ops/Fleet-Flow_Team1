import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class GPSTracking(Base):
    __tablename__ = "gps_tracking"

    tracking_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
