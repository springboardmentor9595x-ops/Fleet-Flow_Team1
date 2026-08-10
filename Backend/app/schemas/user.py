from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, ConfigDict, field_validator
import re

# ─── Password strength rules ───────────────────────────────────────────────────
PASSWORD_RULES = [
    (r".{8,}",              "At least 8 characters"),
    (r"[A-Z]",             "At least one uppercase letter"),
    (r"[a-z]",             "At least one lowercase letter"),
    (r"\d",                "At least one digit (0–9)"),
    (r'[!@#$%^&*()\-_=+\[\]{}|;:,.<>?/\\\'"`~]', "At least one special character"),
]

def validate_password_strength(v: str) -> str:
    failures = [msg for pattern, msg in PASSWORD_RULES if not re.search(pattern, v)]
    if failures:
        raise ValueError("Weak password. Requirements: " + " · ".join(failures))
    return v


class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    role: Optional[str] = "Pending"
    is_verified: bool = False


class UserCreate(BaseModel):
    """Schema accepted from clients on /auth/signup. Drivers do not require access_code; elevated roles require MANAGER_ACCESS_CODE."""
    full_name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None
    role: Optional[str] = "Driver"
    access_code: Optional[str] = None

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return validate_password_strength(v)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(UserBase):
    user_id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None


class RoleApprove(BaseModel):
    """Admin or FleetManager submits this to approve a pending user and assign a role."""
    pending_user_email: str   # email of the new user awaiting role
    approved_role: str        # Admin | FleetManager | Driver | Dispatcher
    otp_code: str             # OTP sent to the approver's email


class PasswordReset(BaseModel):
    """Schema for resetting user password using OTP verification."""
    email: EmailStr
    otp_code: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return validate_password_strength(v)
