from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.notification import NotificationResponse, UnreadCountResponse
from app.crud.notification import (
    list_notifications_for_user, get_unread_count,
    mark_notification_read, mark_all_notifications_read
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=List[NotificationResponse])
def get_user_notifications(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    role_val = current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role)
    return list_notifications_for_user(db, user_id=current_user.user_id, user_role=role_val, limit=limit)


@router.get("/unread-count", response_model=UnreadCountResponse)
def get_user_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    role_val = current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role)
    count = get_unread_count(db, user_id=current_user.user_id, user_role=role_val)
    return UnreadCountResponse(unread_count=count)


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    n = mark_notification_read(db, notification_id)
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    return n


@router.post("/mark-all-read")
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    role_val = current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role)
    count = mark_all_notifications_read(db, user_id=current_user.user_id, user_role=role_val)
    return {"message": f"Marked {count} notifications as read", "marked_count": count}
