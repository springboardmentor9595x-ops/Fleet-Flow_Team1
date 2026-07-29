import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class Trip(Base):
    __tablename__ = "trips"

    trip_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
    shipment_id = Column(String(36), ForeignKey("shipments.shipment_id"), nullable=True)
