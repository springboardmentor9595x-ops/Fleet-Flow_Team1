import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class FuelRecord(Base):
    __tablename__ = "fuel_records"

    fuel_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
