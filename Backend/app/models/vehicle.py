import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime
from app.database import Base

class Vehicle(Base):
    __tablename__ = "vehicles"

    vehicle_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    license_plate = Column(String(50), unique=True, nullable=False, index=True)
    make_model = Column(String(100), nullable=False)
    vehicle_type = Column(String(50), nullable=False, default="Truck")
    capacity_kg = Column(Float, nullable=False, default=5000.0)
    status = Column(String(30), nullable=False, default="Available")  # Available, In Transit, Maintenance
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
