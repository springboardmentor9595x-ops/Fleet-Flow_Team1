from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict

class GPSPing(BaseModel):
    vehicle_id: str
    latitude: float
    longitude: float
    speed: Optional[float] = 0.0
    recorded_time: Optional[datetime] = None

class GPSResponse(GPSPing):
    tracking_id: str
    recorded_time: datetime

    model_config = ConfigDict(from_attributes=True)
