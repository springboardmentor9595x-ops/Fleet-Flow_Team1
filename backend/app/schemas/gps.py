from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

class GPSCreate(BaseModel):
    registration_number: str
    latitude: float
    longitude: float
    speed: float = 0

class GPSOut(BaseModel):
    tracking_id: UUID
    latitude: float
    longitude: float
    speed: float
    recorded_at: datetime

    class Config:
        from_attributes = True