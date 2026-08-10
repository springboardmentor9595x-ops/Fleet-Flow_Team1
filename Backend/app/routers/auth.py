from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.config import settings
from app.core.deps import get_db, get_current_user
from app.core.security import create_access_token, get_password_hash
from app.core.email import send_role_approval_email
from app.crud.user import (
    get_user_by_email, create_user, authenticate_user, delete_user, get_user_by_id,
    get_admins_and_managers, get_pending_users, approve_user_role,
)
from app.crud.otp import create_otp, verify_otp
from app.models.user import User, RoleEnum
from app.schemas.user import UserCreate, UserResponse, Token, UserLogin, RoleApprove, PasswordReset
from app.schemas.otp import OTPRequest, OTPVerify, OTPResponse

router = APIRouter(prefix="/auth", tags=["auth"])


# ─── OTP endpoints ────────────────────────────────────────────────────────────

@router.post("/request-otp", response_model=OTPResponse)
def request_otp(otp_in: OTPRequest, db: Session = Depends(get_db)):
    """Request a new OTP sent to specified email."""
    create_otp(db, email=otp_in.email, purpose=otp_in.purpose or "signup")
    return OTPResponse(message=f"OTP sent to {otp_in.email}.", success=True)


@router.post("/verify-otp", response_model=OTPResponse)
def verify_otp_endpoint(otp_in: OTPVerify, db: Session = Depends(get_db)):
    """Verify an OTP code submitted by user."""
    is_valid, msg = verify_otp(db, email=otp_in.email, otp_code=otp_in.otp_code, purpose=otp_in.purpose or "signup")
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
    return OTPResponse(message=msg, success=True)


@router.post("/reset-password", response_model=OTPResponse)
def reset_password(reset_in: PasswordReset, db: Session = Depends(get_db)):
    """
    Resets user password after verifying 6-digit OTP sent to their email address.
    """
    user = get_user_by_email(db, email=reset_in.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email address."
        )

    is_valid, msg = verify_otp(
        db,
        email=reset_in.email,
        otp_code=reset_in.otp_code,
        purpose="reset_password"
    )
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    # Update password and mark user verified
    user.password = get_password_hash(reset_in.new_password)
    user.is_verified = True
    db.commit()

    return OTPResponse(message="Password reset successfully. You can now log in with your new password.", success=True)


# ─── Signup ───────────────────────────────────────────────────────────────────

@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user.
    - Driver role: free registration, no access code required.
    - Admin, FleetManager, Dispatcher roles: requires valid MANAGER_ACCESS_CODE.
    """
    if get_user_by_email(db, email=user_in.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    requested_role = user_in.role or "Driver"
    elevated_roles = ["Admin", "FleetManager", "Dispatcher"]

    if requested_role in elevated_roles:
        if not user_in.access_code or user_in.access_code.strip() != settings.MANAGER_ACCESS_CODE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid or missing Manager Access Code. A secret code is required to register as {requested_role}. Drivers do not require a code."
            )

    # Create user with requested role
    user = create_user(db, user_in)

    # Send email-verification OTP to the user
    create_otp(db, email=user.email, purpose="signup")

    access_token = create_access_token(subject=user.email, role=user.role)
    return {"access_token": access_token, "token_type": "bearer", "user": user}


# ─── Login ────────────────────────────────────────────────────────────────────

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
    return {"access_token": access_token, "token_type": "bearer", "user": user}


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
    return {"access_token": access_token, "token_type": "bearer", "user": user}


# ─── Role approval (Admin/FleetManager) ──────────────────────────────────────

@router.post("/approve-role", response_model=UserResponse)
def approve_role(
    approval: RoleApprove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Admin/FleetManager approves a pending user and assigns them a role.
    Requires the OTP that was sent to the approver's email on new signup.
    """
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or FleetManager can approve user roles."
        )

    # Verify the approver's OTP
    is_valid, msg = verify_otp(
        db,
        email=current_user.email,
        otp_code=approval.otp_code,
        purpose="approve_role"
    )
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"OTP invalid: {msg}")

    # Approve the pending user
    valid_roles = {"Admin", "FleetManager", "Driver", "Dispatcher"}
    if approval.approved_role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role '{approval.approved_role}'. Must be one of: {', '.join(sorted(valid_roles))}"
        )

    updated_user = approve_user_role(db, approval.pending_user_email, approval.approved_role)
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Pending user '{approval.pending_user_email}' not found."
        )

    return updated_user


@router.get("/pending-users", response_model=list[UserResponse])
def list_pending_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all users with Pending role awaiting role approval."""
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Access denied.")
    return get_pending_users(db)


# ─── Profile / Account ────────────────────────────────────────────────────────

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
    """Admin or self endpoint to delete a user account."""
    if current_user.user_id != user_id and current_user.role != "Admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permission denied.")
    success = delete_user(db, user_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found.")
    return {"message": "User account deleted successfully.", "success": True}
