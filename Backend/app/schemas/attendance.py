from typing import Optional
from datetime import datetime, date
from pydantic import BaseModel, ConfigDict


class AttendanceCreate(BaseModel):
    driver_id: str
    date: date
    status: str = "Present"  # Present, Leave, Absent, On Trip
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    remarks: Optional[str] = None


class AttendanceUpdate(BaseModel):
    status: Optional[str] = None
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    remarks: Optional[str] = None


class AttendanceResponse(BaseModel):
    attendance_id: str
    driver_id: str
    date: date
    status: str
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    remarks: Optional[str] = None
    marked_by: Optional[str] = None
    created_at: datetime

    # Embedded details for UI
    driver_name: Optional[str] = None
    license_number: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class DriverAttendanceSummary(BaseModel):
    driver_id: str
    driver_name: str
    total_days: int
    present_days: int
    leave_days: int
    absent_days: int
    attendance_rate_pct: float
