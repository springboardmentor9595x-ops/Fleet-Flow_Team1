import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey
from app.database import Base


class Vehicle(Base):
    __tablename__ = "vehicles"

    vehicle_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    license_plate = Column(String(50), unique=True, nullable=False, index=True)
    make_model = Column(String(100), nullable=False)
    vehicle_type = Column(String(50), nullable=False, default="Truck")  # Truck, Van, Trailer, Electric Van
    capacity_kg = Column(Float, nullable=False, default=5000.0)
    fuel_type = Column(String(30), nullable=False, default="Diesel")  # Diesel, Petrol, Electric, CNG
    fuel_capacity_liters = Column(Float, nullable=False, default=150.0)
    current_odometer = Column(Float, nullable=False, default=0.0)
    assigned_driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
    status = Column(String(30), nullable=False, default="Available")  # Available, Assigned, In Transit, Maintenance
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
