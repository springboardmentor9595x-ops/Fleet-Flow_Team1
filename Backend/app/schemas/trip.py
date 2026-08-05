from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict

class TripBase(BaseModel):
    vehicle_id: str
    driver_id: str
    shipment_id: str
    start_location: str
    destination: str
    start_lat: Optional[float] = 37.7749
    start_lng: Optional[float] = -122.4194
    destination_lat: Optional[float] = 34.0522
    destination_lng: Optional[float] = -118.2437
    route_type: Optional[str] = "fastest"

class TripCreate(TripBase):
    distance: Optional[float] = 0.0
    estimated_duration: Optional[float] = 0.0

class TripResponse(TripBase):
    trip_id: str
    status: str
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    distance: float
    estimated_duration: float
    eta: Optional[str] = None
    remaining_distance_km: Optional[float] = None
    remaining_duration_mins: Optional[float] = None
    route_geometry: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class RouteOptionsRequest(BaseModel):
    start_lat: float
    start_lng: float
    dest_lat: float
    dest_lng: float
