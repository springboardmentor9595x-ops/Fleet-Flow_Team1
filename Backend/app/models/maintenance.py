import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class VehicleMaintenance(Base):
    __tablename__ = "vehicle_maintenance"

    maintenance_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    vehicle_id = Column(String(36), ForeignKey("vehicles.vehicle_id"), nullable=True)
