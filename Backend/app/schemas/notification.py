from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class NotificationCreate(BaseModel):
    user_id: Optional[str] = None
    target_role: Optional[str] = None
    title: str
    message: str
    type: str = "SYSTEM"  # MAINTENANCE, DELIVERY, DELAY, ASSIGNMENT, SYSTEM
    severity: str = "INFO"  # INFO, WARNING, CRITICAL
    reference_id: Optional[str] = None


class NotificationResponse(BaseModel):
    notification_id: str
    user_id: Optional[str] = None
    target_role: Optional[str] = None
    title: str
    message: str
    type: str
    severity: str
    reference_id: Optional[str] = None
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UnreadCountResponse(BaseModel):
    unread_count: int
