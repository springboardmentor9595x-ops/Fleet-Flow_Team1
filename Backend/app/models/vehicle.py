import uuid
from sqlalchemy import Column, String
from app.database import Base

class Vehicle(Base):
    __tablename__ = "vehicles"

    vehicle_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
