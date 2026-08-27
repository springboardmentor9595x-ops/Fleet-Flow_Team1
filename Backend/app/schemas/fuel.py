from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class FuelRecordCreate(BaseModel):
    vehicle_id: str
    driver_id: Optional[str] = None
    fuel_amount_liters: float
    fuel_cost: float
    cost_per_liter: Optional[float] = None
    odometer_reading: Optional[float] = None
    refill_date: Optional[datetime] = None
    fuel_station: Optional[str] = None
    notes: Optional[str] = None


class FuelRecordUpdate(BaseModel):
    fuel_amount_liters: Optional[float] = None
    fuel_cost: Optional[float] = None
    cost_per_liter: Optional[float] = None
    odometer_reading: Optional[float] = None
    fuel_station: Optional[str] = None
    notes: Optional[str] = None


class FuelRecordResponse(BaseModel):
    fuel_id: str
    vehicle_id: str
    driver_id: Optional[str] = None
    fuel_amount_liters: float
    fuel_cost: float
    cost_per_liter: Optional[float] = None
    odometer_reading: Optional[float] = None
    refill_date: datetime
    fuel_station: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    # Computed fields
    vehicle_license_plate: Optional[str] = None
    driver_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class FuelEfficiencySummary(BaseModel):
    vehicle_id: str
    license_plate: str
    total_fuel_liters: float
    total_fuel_cost: float
    total_distance_km: float
    average_km_per_liter: float
    cost_per_km: float
    refill_count: int
