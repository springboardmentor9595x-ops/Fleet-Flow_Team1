import uuid
from sqlalchemy import Column, String, ForeignKey
from app.database import Base

class Attendance(Base):
    __tablename__ = "attendance"

    attendance_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    driver_id = Column(String(36), ForeignKey("drivers.driver_id"), nullable=True)
