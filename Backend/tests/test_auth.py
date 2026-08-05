import uuid
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models.otp import OTPVerification

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["message"] == "FleetFlow API running"

def test_auth_flow_and_account_deletion():
    # 1. Signup with unique email
    test_email = f"user_{uuid.uuid4().hex[:8]}@fleetflow.com"
    signup_payload = {
        "email": test_email,
        "password": "securepassword123",
        "full_name": "Test User OTP",
        "phone": "1234567890",
        "role": "Driver"
    }
    signup_res = client.post("/auth/signup", json=signup_payload)
    assert signup_res.status_code == 201
    data = signup_res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == test_email
    assert data["user"]["is_verified"] is False
    assert "dev_otp" not in data  # dev_otp removed as requested

    # 2. Fetch OTP from DB directly for testing verification
    db = SessionLocal()
    otp_record = db.query(OTPVerification).filter(
        OTPVerification.email == test_email,
        OTPVerification.is_used == False
    ).first()
    assert otp_record is not None
    otp_code = otp_record.otp_code
    db.close()

    # 3. Verify OTP code
    good_verify_res = client.post("/auth/verify-otp", json={"email": test_email, "otp_code": otp_code, "purpose": "signup"})
    assert good_verify_res.status_code == 200
    assert good_verify_res.json()["success"] is True

    # 4. Check /auth/me to verify user is_verified status is now True
    login_payload = {
        "email": test_email,
        "password": "securepassword123"
    }
    login_res = client.post("/auth/login", json=login_payload)
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["is_verified"] is True

    # 5. Delete Account (DELETE /auth/me)
    del_res = client.delete("/auth/me", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["success"] is True

    # 6. Verify account no longer exists
    login_again = client.post("/auth/login", json=login_payload)
    assert login_again.status_code == 401

def test_protected_route_unauthorized():
    response = client.get("/auth/me")
    assert response.status_code == 401
