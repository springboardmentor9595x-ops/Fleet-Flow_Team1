from pydantic import BaseModel
from uuid import UUID

class DriverCreate(BaseModel):
    license_number: str
    experience_years: int = 0
    address: str | None = None
    user_id: UUID | None = None

class DriverOut(BaseModel):
    driver_id: UUID
    license_number: str
    experience_years: int
    address: str | None
    status: str
    user_id: UUID | None

    class Config:
        from_attributes = True