import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "FleetFlow API running"}

def test_auth_flow():
    # 1. Signup
    signup_payload = {
        "email": "testuser@fleetflow.com",
        "password": "securepassword123",
        "full_name": "Test User",
        "phone": "1234567890",
        "role": "Driver"
    }
    signup_res = client.post("/auth/signup", json=signup_payload)
    # If user already exists from previous runs, handle gracefully or assert 201/400
    if signup_res.status_code == 400:
        assert signup_res.json()["detail"] == "User with this email already exists."
    else:
        assert signup_res.status_code == 201
        data = signup_res.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["email"] == "testuser@fleetflow.com"

    # 2. Login
    login_payload = {
        "email": "testuser@fleetflow.com",
        "password": "securepassword123"
    }
    login_res = client.post("/auth/login", json=login_payload)
    assert login_res.status_code == 200
    login_data = login_res.json()
    token = login_data["access_token"]
    assert token is not None

    # 3. Get /auth/me (Protected route with JWT)
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/auth/me", headers=headers)
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "testuser@fleetflow.com"
    assert me_data["full_name"] == "Test User"

def test_protected_route_unauthorized():
    response = client.get("/auth/me")
    assert response.status_code == 401
