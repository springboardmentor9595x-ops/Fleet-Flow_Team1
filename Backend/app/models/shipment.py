import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class Shipment(Base):
    __tablename__ = "shipments"

    shipment_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
