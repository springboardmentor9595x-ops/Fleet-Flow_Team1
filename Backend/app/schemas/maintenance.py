from typing import Optional
from datetime import datetime, date
from pydantic import BaseModel, ConfigDict


class MaintenanceCreate(BaseModel):
    vehicle_id: str
    maintenance_type: str  # Oil Change, Tire Replacement, Engine Service, Brake Service, General Inspection
    service_date: date
    next_service_date: date
    cost: float = 0.0
    status: str = "Scheduled"  # Scheduled, In Progress, Completed, Cancelled
    remarks: Optional[str] = None
    performed_by: Optional[str] = None


class MaintenanceUpdate(BaseModel):
    maintenance_type: Optional[str] = None
    service_date: Optional[date] = None
    next_service_date: Optional[date] = None
    cost: Optional[float] = None
    status: Optional[str] = None
    remarks: Optional[str] = None
    performed_by: Optional[str] = None


class MaintenanceResponse(BaseModel):
    maintenance_id: str
    vehicle_id: str
    maintenance_type: str
    service_date: date
    next_service_date: date
    cost: float
    status: str
    remarks: Optional[str] = None
    performed_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    # Vehicle details embedded for frontend
    vehicle_license_plate: Optional[str] = None
    vehicle_make_model: Optional[str] = None
    is_overdue: Optional[bool] = False
    is_upcoming_7_days: Optional[bool] = False

    model_config = ConfigDict(from_attributes=True)
