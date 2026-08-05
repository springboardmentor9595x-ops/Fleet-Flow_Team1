import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text
from app.database import Base

class Trip(Base):
    __tablename__ = "trips"

    trip_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=False)
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=False)
    shipment_id = Column(String(36), ForeignKey("shipments.shipment_id"), nullable=False)
    start_location = Column(String(255), nullable=False)
    destination = Column(String(255), nullable=False)
    start_lat = Column(Float, nullable=True)
    start_lng = Column(Float, nullable=True)
    destination_lat = Column(Float, nullable=True)
    destination_lng = Column(Float, nullable=True)
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    distance = Column(Float, nullable=False, default=0.0)  # in km
    estimated_duration = Column(Float, nullable=False, default=0.0)  # in minutes
    status = Column(String(30), nullable=False, default="Scheduled")  # Scheduled, In Transit, Completed, Cancelled
    route_type = Column(String(30), nullable=False, default="fastest")  # fastest, shortest, traffic_avoidance, fuel_efficient
    route_geometry = Column(Text, nullable=True)  # JSON string of [[lat, lng], ...]
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
