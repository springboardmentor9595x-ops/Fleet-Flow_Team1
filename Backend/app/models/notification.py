import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Boolean, Text
from app.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.user_id"), nullable=True)  # Null if broad role broadcast
    target_role = Column(String(30), nullable=True)  # Admin, FleetManager, Dispatcher, Driver
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False, default="SYSTEM")  # MAINTENANCE, DELIVERY, DELAY, ASSIGNMENT, SYSTEM
    severity = Column(String(20), nullable=False, default="INFO")  # INFO, WARNING, CRITICAL
    reference_id = Column(String(50), nullable=True)  # e.g. shipment_id or maintenance_id
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
