from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password

def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()

def get_user_by_id(db: Session, user_id: str) -> Optional[User]:
    return db.query(User).filter(User.user_id == user_id).first()

def create_user(db: Session, user_in: UserCreate) -> User:
    hashed_password = get_password_hash(user_in.password)
    db_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        password=hashed_password,
        phone=user_in.phone,
        role=user_in.role or "Driver",
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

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
