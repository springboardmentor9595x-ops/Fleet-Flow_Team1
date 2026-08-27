import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey
from app.database import Base


class Driver(Base):
    __tablename__ = "drivers"

    driver_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.user_id"), unique=True, nullable=False)
    license_number = Column(String(50), nullable=False)
    experience_years = Column(Integer, default=1, nullable=False)
    address = Column(String(255), nullable=True)
    assigned_vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
    status = Column(String(30), nullable=False, default="Available")  # Available, Assigned, On Duty, Off Duty, Suspended
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
