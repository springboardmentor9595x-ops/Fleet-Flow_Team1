from typing import List, Optional, Dict, Any
from datetime import date, datetime
from sqlalchemy.orm import Session
from app.models.attendance import Attendance
from app.models.driver import Driver
from app.models.user import User
from app.schemas.attendance import AttendanceCreate, AttendanceUpdate, DriverAttendanceSummary


def mark_or_update_attendance(
    db: Session,
    att_in: AttendanceCreate,
    marked_by: Optional[str] = None
) -> Attendance:
    existing = db.query(Attendance).filter(
        Attendance.driver_id == att_in.driver_id,
        Attendance.date == att_in.date
    ).first()

    if existing:
        existing.status = att_in.status
        if att_in.check_in_time:
            existing.check_in_time = att_in.check_in_time
        if att_in.check_out_time:
            existing.check_out_time = att_in.check_out_time
        if att_in.remarks:
            existing.remarks = att_in.remarks
        if marked_by:
            existing.marked_by = marked_by
        db.commit()
        db.refresh(existing)
        return existing

    record = Attendance(
        driver_id=att_in.driver_id,
        date=att_in.date,
        status=att_in.status,
        check_in_time=att_in.check_in_time or (datetime.utcnow() if att_in.status == "Present" else None),
        check_out_time=att_in.check_out_time,
        remarks=att_in.remarks,
        marked_by=marked_by,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_attendance_records(
    db: Session,
    driver_id: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> List[Attendance]:
    q = db.query(Attendance)
    if driver_id:
        q = q.filter(Attendance.driver_id == driver_id)
    if start_date:
        q = q.filter(Attendance.date >= start_date)
    if end_date:
        q = q.filter(Attendance.date <= end_date)
    return q.order_by(Attendance.date.desc()).all()


def get_driver_attendance_summary(db: Session, driver_id: str) -> Optional[DriverAttendanceSummary]:
    driver = db.query(Driver).filter(Driver.driver_id == driver_id).first()
    if not driver:
        return None
    user = db.query(User).filter(User.user_id == driver.user_id).first()
    driver_name = user.full_name if user else "Unknown Driver"

    records = db.query(Attendance).filter(Attendance.driver_id == driver_id).all()
    total = len(records)
    present = sum(1 for r in records if r.status in ["Present", "On Trip"])
    leave = sum(1 for r in records if r.status == "Leave")
    absent = sum(1 for r in records if r.status == "Absent")

    rate = round((present / total) * 100.0, 1) if total > 0 else 100.0

    return DriverAttendanceSummary(
        driver_id=driver_id,
        driver_name=driver_name,
        total_days=total,
        present_days=present,
        leave_days=leave,
        absent_days=absent,
        attendance_rate_pct=rate
    )
