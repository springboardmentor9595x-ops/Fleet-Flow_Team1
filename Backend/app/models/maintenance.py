import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Float, DateTime, Date, ForeignKey, Text
from app.database import Base


class VehicleMaintenance(Base):
    __tablename__ = "vehicle_maintenance"

    maintenance_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=False)
    maintenance_type = Column(String(50), nullable=False)  # Oil Change, Tire Replacement, Engine Service, Brake Service, General Inspection
    service_date = Column(Date, nullable=False)
    next_service_date = Column(Date, nullable=False)
    cost = Column(Float, nullable=False, default=0.0)
    status = Column(String(30), nullable=False, default="Scheduled")  # Scheduled, In Progress, Completed, Cancelled
    remarks = Column(Text, nullable=True)
    performed_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
