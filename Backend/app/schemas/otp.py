from typing import Optional
from pydantic import BaseModel, EmailStr

class OTPRequest(BaseModel):
    email: EmailStr
    purpose: Optional[str] = "signup"

class OTPVerify(BaseModel):
    email: EmailStr
    otp_code: str
    purpose: Optional[str] = "signup"

class OTPResponse(BaseModel):
    message: str
    success: bool
