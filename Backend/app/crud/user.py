from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.user import User, RoleEnum
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: str) -> Optional[User]:
    return db.query(User).filter(User.user_id == user_id).first()


def get_pending_users(db: Session) -> List[User]:
    """Return all users whose role is Pending — awaiting admin role approval."""
    return db.query(User).filter(User.role == RoleEnum.Pending).all()


def get_admins_and_managers(db: Session) -> List[User]:
    """Return all Admin and FleetManager users (to notify on new signup)."""
    return db.query(User).filter(
        User.role.in_([RoleEnum.Admin, RoleEnum.FleetManager])
    ).all()


def create_user(db: Session, user_in: UserCreate) -> User:
    hashed_password = get_password_hash(user_in.password)

    # Validate role enum
    user_role = RoleEnum.Driver
    if user_in.role and user_in.role in [r.value for r in RoleEnum]:
        user_role = RoleEnum(user_in.role)

    db_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        password=hashed_password,
        phone=user_in.phone,
        role=user_role,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def approve_user_role(db: Session, pending_user_email: str, approved_role: str) -> Optional[User]:
    """Set the role of a pending user. Returns updated user or None if not found."""
    valid_roles = {r.value for r in RoleEnum} - {RoleEnum.Pending.value}
    if approved_role not in valid_roles:
        return None

    user = get_user_by_email(db, pending_user_email)
    if not user:
        return None

    user.role = RoleEnum(approved_role)
    user.is_verified = True  # Also mark as verified when a manager approves
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.password):
        return None
    return user


def delete_user(db: Session, user_id: str) -> bool:
    user = get_user_by_id(db, user_id)
    if not user:
        return False

    # Delete associated Driver record if present
    from app.models.driver import Driver
    from app.models.otp import OTPVerification

    db.query(Driver).filter(Driver.user_id == user_id).delete(synchronize_session=False)
    db.query(OTPVerification).filter(OTPVerification.email == user.email).delete(synchronize_session=False)

    db.delete(user)
    db.commit()
    return True
