import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def get_auth_header():
    # Helper to sign up/login an admin user and get bearer token
    email = "admin_shipment_test@fleetflow.com"
    signup_payload = {
        "email": email,
        "password": "password123",
        "full_name": "Admin Tester",
        "phone": "1234567890",
        "role": "Admin"
    }
    client.post("/auth/signup", json=signup_payload)
    login_res = client.post("/auth/login", json={"email": email, "password": "password123"})
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_shipment_crud_and_status_lifecycle():
    headers = get_auth_header()

    # 1. Create Shipment
    create_payload = {
        "source": "New York Hub, NY",
        "destination": "Boston Distribution Center, MA",
        "customer_name": "Acme Logistics Corp",
        "shipment_weight": 1450.5,
        "source_lat": 40.7128,
        "source_lng": -74.0060,
        "destination_lat": 42.3601,
        "destination_lng": -71.0589
    }
    res = client.post("/api/v1/shipments", json=create_payload, headers=headers)
    assert res.status_code == 201
    shipment_data = res.json()
    shipment_id = shipment_data["shipment_id"]
    assert shipment_data["status"] == "Created"
    assert shipment_data["tracking_number"].startswith("TRK-")

    # 2. List Shipments
    list_res = client.get("/api/v1/shipments", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # 3. Update Shipment Status Stage (Created -> In Transit)
    status_res = client.patch(
        f"/api/v1/shipments/{shipment_id}/status",
        json={"status": "In Transit", "note": "Departed terminal"},
        headers=headers
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "In Transit"

    # 4. Fetch Shipment History Timeline
    detail_res = client.get(f"/api/v1/shipments/{shipment_id}", headers=headers)
    assert detail_res.status_code == 200
    assert "In Transit" in detail_res.json()["status_history"]

    # 5. Fetch Shipment Alerts
    alerts_res = client.get("/api/v1/shipments/alerts", headers=headers)
    assert alerts_res.status_code == 200

    # 6. Complete Delivery
    delivered_res = client.patch(
        f"/api/v1/shipments/{shipment_id}/status",
        json={"status": "Delivered", "note": "Package received at destination"},
        headers=headers
    )
    assert delivered_res.status_code == 200
    assert delivered_res.json()["status"] == "Delivered"
    assert delivered_res.json()["actual_delivery_time"] is not None
