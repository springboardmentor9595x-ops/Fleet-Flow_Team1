from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.notification import Notification
from app.schemas.notification import NotificationCreate


def create_notification(db: Session, n_in: NotificationCreate) -> Notification:
    notif = Notification(
        user_id=n_in.user_id,
        target_role=n_in.target_role,
        title=n_in.title,
        message=n_in.message,
        type=n_in.type,
        severity=n_in.severity,
        reference_id=n_in.reference_id,
        is_read=False,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif


def list_notifications_for_user(
    db: Session,
    user_id: str,
    user_role: str,
    limit: int = 50
) -> List[Notification]:
    """
    Fetches notifications explicitly directed to this user,
    or targeted to the user's role, or general broadcasts.
    """
    return db.query(Notification).filter(
        or_(
            Notification.user_id == user_id,
            Notification.target_role == user_role,
            Notification.target_role.is_(None)
        )
    ).order_by(Notification.created_at.desc()).limit(limit).all()


def get_unread_count(db: Session, user_id: str, user_role: str) -> int:
    return db.query(Notification).filter(
        Notification.is_read == False,
        or_(
            Notification.user_id == user_id,
            Notification.target_role == user_role,
            Notification.target_role.is_(None)
        )
    ).count()


def mark_notification_read(db: Session, notification_id: str) -> Optional[Notification]:
    notif = db.query(Notification).filter(Notification.notification_id == notification_id).first()
    if not notif:
        return None
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif


def mark_all_notifications_read(db: Session, user_id: str, user_role: str) -> int:
    notifs = db.query(Notification).filter(
        Notification.is_read == False,
        or_(
            Notification.user_id == user_id,
            Notification.target_role == user_role,
            Notification.target_role.is_(None)
        )
    ).all()
    count = len(notifs)
    for n in notifs:
        n.is_read = True
    db.commit()
    return count
