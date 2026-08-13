from pydantic import BaseModel
from uuid import UUID

class VehicleCreate(BaseModel):
    registration_number: str
    vehicle_type: str
    brand: str | None = None
    model: str | None = None
    manufacture_year: int | None = None
    fuel_type: str | None = None
    capacity: int | None = None
    assigned_driver_id: UUID | None = None

class VehicleOut(BaseModel):
    vehicle_id: UUID
    registration_number: str
    vehicle_type: str
    brand: str | None
    model: str | None
    manufacture_year: int | None
    fuel_type: str | None
    capacity: int | None
    status: str

    class Config:
        from_attributes = True