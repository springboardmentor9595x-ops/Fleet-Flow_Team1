from pydantic import BaseModel
from typing import Optional


# ─── Vehicle Schemas ───────────────────────────────────────────────────────────

class VehicleCreate(BaseModel):
    license_plate: str
    make_model: str
    vehicle_type: str = "Truck"
    capacity_kg: float = 5000.0

class VehicleUpdate(BaseModel):
    license_plate: Optional[str] = None
    make_model: Optional[str] = None
    vehicle_type: Optional[str] = None
    capacity_kg: Optional[float] = None
    status: Optional[str] = None

class VehicleResponse(BaseModel):
    vehicle_id: str
    license_plate: str
    make_model: str
    vehicle_type: str
    capacity_kg: float
    status: str
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None

    class Config:
        from_attributes = True


# ─── Driver Schemas ────────────────────────────────────────────────────────────

class DriverCreate(BaseModel):
    user_id: str
    license_number: str

class DriverStatusUpdate(BaseModel):
    status: str  # Available | On Duty | Off Duty

class DriverResponse(BaseModel):
    driver_id: str
    user_id: str
    license_number: str
    status: str
    current_lat: Optional[float] = None
    current_lng: Optional[float] = None

    class Config:
        from_attributes = True


# ─── User summary (for dropdown in assign-driver UI) ──────────────────────────

class UserSummary(BaseModel):
    user_id: str
    full_name: str
    email: str
    role: str

    class Config:
        from_attributes = True


# ─── Admin action responses ────────────────────────────────────────────────────

class DeleteResult(BaseModel):
    deleted_count: int
    message: str
