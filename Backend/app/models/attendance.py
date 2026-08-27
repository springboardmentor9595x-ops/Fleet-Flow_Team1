import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, DateTime, Date, ForeignKey, Text, UniqueConstraint
from app.database import Base


class Attendance(Base):
    __tablename__ = "attendance"

    attendance_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=False)
    date = Column(Date, nullable=False, default=date.today)
    status = Column(String(30), nullable=False, default="Present")  # Present, Leave, Absent, On Trip
    check_in_time = Column(DateTime, nullable=True)
    check_out_time = Column(DateTime, nullable=True)
    remarks = Column(Text, nullable=True)
    marked_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("driver_id", "date", name="uq_driver_date_attendance"),
    )
