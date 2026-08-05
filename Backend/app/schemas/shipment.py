from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict

class StatusHistoryItem(BaseModel):
    status: str
    timestamp: str
    updated_by: Optional[str] = None
    note: Optional[str] = None

class ShipmentBase(BaseModel):
    source: str
    destination: str
    customer_name: str
    shipment_weight: float
    source_lat: Optional[float] = 37.7749
    source_lng: Optional[float] = -122.4194
    destination_lat: Optional[float] = 34.0522
    destination_lng: Optional[float] = -118.2437
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None
    expected_delivery_time: Optional[datetime] = None

class ShipmentCreate(ShipmentBase):
    tracking_number: Optional[str] = None

class ShipmentUpdate(BaseModel):
    source: Optional[str] = None
    destination: Optional[str] = None
    customer_name: Optional[str] = None
    shipment_weight: Optional[float] = None
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None
    status: Optional[str] = None
    expected_delivery_time: Optional[datetime] = None

class ShipmentStatusUpdate(BaseModel):
    status: str  # Created, Assigned, In Transit, Delayed, Delivered, Cancelled
    note: Optional[str] = None

class ShipmentResponse(ShipmentBase):
    shipment_id: str
    tracking_number: str
    status: str
    actual_delivery_time: Optional[datetime] = None
    status_history: Optional[str] = "[]"
    is_delayed: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
