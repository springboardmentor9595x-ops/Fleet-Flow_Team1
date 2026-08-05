import secrets
from datetime import datetime, timedelta
from typing import Optional, Tuple
from sqlalchemy.orm import Session
from app.models.otp import OTPVerification
from app.models.user import User
from app.config import settings
from app.core.email import send_otp_email

def generate_otp_code() -> str:
    """Generates a secure random 6-digit OTP string."""
    return f"{secrets.randbelow(1000000):06d}"

def create_otp(db: Session, email: str, purpose: str = "signup", force_new: bool = False) -> Tuple[OTPVerification, bool]:
    """
    Creates or reuses a recent active OTP for this email and purpose,
    saves it in DB, and sends the OTP email.
    Returns (otp_record, email_sent_success)
    """
    if not force_new:
        # Check if an active, unexpired OTP was created in the last 60 seconds
        recent_cutoff = datetime.utcnow() - timedelta(seconds=60)
        existing_otp = db.query(OTPVerification).filter(
            OTPVerification.email == email,
            OTPVerification.purpose == purpose,
            OTPVerification.is_used == False,
            OTPVerification.created_at >= recent_cutoff,
            OTPVerification.expires_at > datetime.utcnow()
        ).first()

        if existing_otp:
            # Reuse recent OTP to prevent race invalidation
            email_sent = send_otp_email(email=email, otp_code=existing_otp.otp_code, purpose=purpose)
            return existing_otp, email_sent

    # Deactivate existing active OTPs for this email/purpose
    db.query(OTPVerification).filter(
        OTPVerification.email == email,
        OTPVerification.purpose == purpose,
        OTPVerification.is_used == False
    ).update({"is_used": True}, synchronize_session=False)

    otp_code = generate_otp_code()
    expires_at = datetime.utcnow() + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)

    db_otp = OTPVerification(
        email=email,
        otp_code=otp_code,
        purpose=purpose,
        expires_at=expires_at,
        is_used=False
    )
    db.add(db_otp)
    db.commit()
    db.refresh(db_otp)

    # Send email
    email_sent = send_otp_email(email=email, otp_code=otp_code, purpose=purpose)
    return db_otp, email_sent

def verify_otp(db: Session, email: str, otp_code: str, purpose: str = "signup") -> Tuple[bool, str]:
    """
    Verifies if the given OTP is valid, active, and unexpired.
    If valid, marks the OTP as used and sets User.is_verified = True if user exists.
    Returns (is_valid, message)
    """
    otp_record = db.query(OTPVerification).filter(
        OTPVerification.email == email,
        OTPVerification.otp_code == otp_code,
        OTPVerification.purpose == purpose,
        OTPVerification.is_used == False
    ).order_by(OTPVerification.created_at.desc()).first()

    if not otp_record:
        return False, "Invalid OTP code."

    if datetime.utcnow() > otp_record.expires_at:
        return False, "OTP code has expired. Please request a new code."

    # Mark OTP as used
    otp_record.is_used = True
    
    # Mark User as verified if user exists
    user = db.query(User).filter(User.email == email).first()
    if user:
        user.is_verified = True

    db.commit()
    return True, "Email verified successfully."
