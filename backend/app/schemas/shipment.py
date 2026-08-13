from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

class ShipmentCreate(BaseModel):
    customer_name: str
    origin: str
    destination: str

class AssignShipment(BaseModel):
    registration_number: str
    license_number: str

class ShipmentOut(BaseModel):
    shipment_id: UUID
    customer_name: str
    origin: str
    destination: str
    status: str
    vehicle_id: UUID | None
    driver_id: UUID | None
    delivered_at: datetime | None

    class Config:
        from_attributes = True