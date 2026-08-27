import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

import uuid

def get_auth_header():
    email = f"dispatcher_{uuid.uuid4().hex[:6]}@fleetflow.com"
    signup_payload = {
        "email": email,
        "password": "SecurePass123!",
        "full_name": "Dispatcher Tester",
        "phone": "9876543210",
        "role": "Dispatcher",
        "access_code": "FLEET2026"
    }
    signup_res = client.post("/auth/signup", json=signup_payload)
    token = signup_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_trips_and_route_options():
    headers = get_auth_header()

    # 1. Fetch 4 Route Options
    opts_res = client.get(
        "/api/v1/trips/route-options?start_lat=37.7749&start_lng=-122.4194&dest_lat=34.0522&dest_lng=-118.2437",
        headers=headers
    )
    assert opts_res.status_code == 200
    route_opts = opts_res.json()
    assert "fastest" in route_opts
    assert "shortest" in route_opts
    assert "traffic_avoidance" in route_opts
    assert "fuel_efficient" in route_opts
    assert "duration_formatted" in route_opts["fastest"]

    # 2. Create Shipment
    shipment_res = client.post("/api/v1/shipments", json={
        "source": "San Francisco, CA",
        "destination": "Los Angeles, CA",
        "customer_name": "Pacific Freight Inc",
        "shipment_weight": 850.0
    }, headers=headers)
    shipment_id = shipment_res.json()["shipment_id"]

    # 3. Schedule Trip
    trip_payload = {
        "vehicle_id": "veh-dummy-uuid-1",
        "driver_id": "drv-dummy-uuid-1",
        "shipment_id": shipment_id,
        "start_location": "San Francisco, CA",
        "destination": "Los Angeles, CA",
        "start_lat": 37.7749,
        "start_lng": -122.4194,
        "destination_lat": 34.0522,
        "destination_lng": -118.2437,
        "route_type": "fastest"
    }
    trip_res = client.post("/api/v1/trips", json=trip_payload, headers=headers)
    assert trip_res.status_code == 201
    trip_data = trip_res.json()
    trip_id = trip_data["trip_id"]
    assert trip_data["status"] == "Scheduled"
    assert trip_data["distance"] > 0

    # 4. Start Trip
    start_res = client.post(f"/api/v1/trips/{trip_id}/start", headers=headers)
    assert start_res.status_code == 200
    assert start_res.json()["status"] == "In Transit"

    # 5. Check Shipment status updated to In Transit
    shipment_check = client.get(f"/api/v1/shipments/{shipment_id}", headers=headers)
    assert shipment_check.json()["status"] == "In Transit"

    # 6. Recalculate Route mid-trip
    recalc_res = client.post(f"/api/v1/trips/{trip_id}/recalculate-route?route_type=fuel_efficient", headers=headers)
    assert recalc_res.status_code == 200
    assert recalc_res.json()["route_type"] == "fuel_efficient"

    # 7. End Trip
    end_res = client.post(f"/api/v1/trips/{trip_id}/end", headers=headers)
    assert end_res.status_code == 200
    assert end_res.json()["status"] == "Completed"

    # 8. Check Shipment status updated to Delivered
    delivered_check = client.get(f"/api/v1/shipments/{shipment_id}", headers=headers)
    assert delivered_check.json()["status"] == "Delivered"
