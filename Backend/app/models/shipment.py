import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text
from app.database import Base

class Shipment(Base):
    __tablename__ = "shipments"

    shipment_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tracking_number = Column(String(50), unique=True, nullable=False, index=True)
    source = Column(String(255), nullable=False)
    destination = Column(String(255), nullable=False)
    source_lat = Column(Float, nullable=True)
    source_lng = Column(Float, nullable=True)
    destination_lat = Column(Float, nullable=True)
    destination_lng = Column(Float, nullable=True)
    customer_name = Column(String(150), nullable=False)
    shipment_weight = Column(Float, nullable=False)  # in kg
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
    status = Column(String(30), nullable=False, default="Created")  # Created, Assigned, In Transit, Delayed, Delivered, Cancelled
    expected_delivery_time = Column(DateTime, nullable=True)
    actual_delivery_time = Column(DateTime, nullable=True)
    status_history = Column(Text, nullable=True, default="[]")  # JSON string array of status logs
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
