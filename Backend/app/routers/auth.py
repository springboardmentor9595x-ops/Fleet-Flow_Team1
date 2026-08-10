from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.core.security import create_access_token
from app.core.email import send_role_approval_email
from app.crud.user import (
    get_user_by_email, create_user, authenticate_user, delete_user, get_user_by_id,
    get_admins_and_managers, get_pending_users, approve_user_role,
)
from app.crud.otp import create_otp, verify_otp
from app.models.user import User, RoleEnum
from app.schemas.user import UserCreate, UserResponse, Token, UserLogin, RoleApprove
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


# ─── Signup ───────────────────────────────────────────────────────────────────

@router.post("/signup", response_model=Token, status_code=status.HTTP_201_CREATED)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user. Role is always set to Pending.
    An OTP is sent to every Admin/FleetManager so they can approve the role.
    The new user also receives an email verification OTP.
    """
    if get_user_by_email(db, email=user_in.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    # Create user as Pending
    user = create_user(db, user_in)

    # ── Send email-verification OTP to the new user ──────────────────────────
    create_otp(db, email=user.email, purpose="signup")

    # ── Notify all Admin/FleetManager users with a role-approval OTP ─────────
    approvers = get_admins_and_managers(db)
    for approver in approvers:
        # Each approver gets their own OTP keyed to them (purpose = approve_role)
        otp_record, _ = create_otp(
            db,
            email=approver.email,
            purpose="approve_role",
            force_new=True
        )
        send_role_approval_email(
            approver_email=approver.email,
            approver_name=approver.full_name,
            new_user_email=user.email,
            new_user_name=user.full_name,
            otp_code=otp_record.otp_code,
        )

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
