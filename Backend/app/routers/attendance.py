from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.models.driver import Driver
from app.schemas.attendance import AttendanceCreate, AttendanceResponse, DriverAttendanceSummary
from app.crud.attendance import (
    mark_or_update_attendance, list_attendance_records, get_driver_attendance_summary
)

router = APIRouter(prefix="/attendance", tags=["attendance"])


def format_attendance_response(db: Session, att) -> AttendanceResponse:
    d = db.query(Driver).filter(Driver.driver_id == att.driver_id).first()
    driver_name = None
    license_num = None
    if d:
        license_num = d.license_number
        u = db.query(User).filter(User.user_id == d.user_id).first()
        if u:
            driver_name = u.full_name

    return AttendanceResponse(
        attendance_id=att.attendance_id,
        driver_id=att.driver_id,
        date=att.date,
        status=att.status,
        check_in_time=att.check_in_time,
        check_out_time=att.check_out_time,
        remarks=att.remarks,
        marked_by=att.marked_by,
        created_at=att.created_at,
        driver_name=driver_name,
        license_number=license_num
    )


@router.get("", response_model=List[AttendanceResponse])
def get_attendance(
    driver_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        d = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
        if not d:
            return []
        driver_id = d.driver_id

    records = list_attendance_records(db, driver_id=driver_id, start_date=start_date, end_date=end_date)
    return [format_attendance_response(db, r) for r in records]


@router.post("", response_model=AttendanceResponse, status_code=201)
def record_driver_attendance(
    att_in: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        # Allow Driver to check in for themselves
        if current_user.role == RoleEnum.Driver:
            d = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
            if not d or d.driver_id != att_in.driver_id:
                raise HTTPException(status_code=403, detail="Drivers can only check in for themselves.")
        else:
            raise HTTPException(status_code=403, detail="Access denied.")

    marked_by = current_user.full_name
    record = mark_or_update_attendance(db, att_in, marked_by=marked_by)
    return format_attendance_response(db, record)


@router.get("/summary/{driver_id}", response_model=DriverAttendanceSummary)
def get_driver_summary(
    driver_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        d = db.query(Driver).filter(Driver.user_id == current_user.user_id).first()
        if not d or d.driver_id != driver_id:
            raise HTTPException(status_code=403, detail="Access forbidden to other drivers' stats.")
    
    summary = get_driver_attendance_summary(db, driver_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Driver not found")
    return summary
