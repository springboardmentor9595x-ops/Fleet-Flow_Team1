import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text
from app.database import Base


class FuelRecord(Base):
    __tablename__ = "fuel_records"

    fuel_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=False)
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
    fuel_amount_liters = Column(Float, nullable=False)
    fuel_cost = Column(Float, nullable=False)
    cost_per_liter = Column(Float, nullable=True)
    odometer_reading = Column(Float, nullable=True)
    refill_date = Column(DateTime, nullable=False, default=datetime.utcnow)
    fuel_station = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
