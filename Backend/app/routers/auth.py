from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.core.security import create_access_token
from app.crud.user import get_user_by_email, create_user, authenticate_user, delete_user, get_user_by_id
from app.crud.otp import create_otp, verify_otp
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, Token, UserLogin
from app.schemas.otp import OTPRequest, OTPVerify, OTPResponse

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/request-otp", response_model=OTPResponse)
def request_otp(otp_in: OTPRequest, db: Session = Depends(get_db)):
    """Request a new OTP code sent to specified email address."""
    otp_record, email_sent = create_otp(db, email=otp_in.email, purpose=otp_in.purpose or "signup")
    return OTPResponse(
        message=f"OTP sent successfully to {otp_in.email}.",
        success=True
    )

@router.post("/verify-otp", response_model=OTPResponse)
def verify_otp_endpoint(otp_in: OTPVerify, db: Session = Depends(get_db)):
    """Verify an OTP code submitted by user."""
    is_valid, msg = verify_otp(db, email=otp_in.email, otp_code=otp_in.otp_code, purpose=otp_in.purpose or "signup")
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=msg
        )
    return OTPResponse(
        message=msg,
        success=True
    )

@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    existing_user = get_user_by_email(db, email=user_in.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists."
        )
    user = create_user(db, user_in)
    
    # Automatically send verification OTP email upon signup
    create_otp(db, email=user.email, purpose="signup")

    access_token = create_access_token(subject=user.email, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, email=login_data.email, password=login_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(subject=user.email, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/login/oauth", response_model=Token)
def login_oauth(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = authenticate_user(db, email=form_data.username, password=form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(subject=user.email, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.delete("/me", status_code=status.HTTP_200_OK)
def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deletes current user's account permanently."""
    success = delete_user(db, current_user.user_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")
    return {"message": "User account permanently deleted.", "success": True}

@router.delete("/users/{user_id}", status_code=status.HTTP_200_OK)
def delete_user_by_id(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Admin or self endpoint to delete user account."""
    if current_user.user_id != user_id and current_user.role != "Admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied.")
    success = delete_user(db, user_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")
    return {"message": "User account deleted successfully.", "success": True}
