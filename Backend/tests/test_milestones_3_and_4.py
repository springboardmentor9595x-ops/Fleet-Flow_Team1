import uuid
from datetime import date, datetime, timedelta
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models.user import User, RoleEnum
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.core.security import create_access_token, hash_password

client = TestClient(app)


@pytest.fixture
def auth_headers():
    db = SessionLocal()
    # Create an admin user
    email = f"admin_{uuid.uuid4().hex[:6]}@fleetflow.com"
    user = User(
        email=email,
        password=hash_password("AdminPass123!"),
        full_name="Fleet Admin",
        role=RoleEnum.Admin,
        is_verified=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.email, role=user.role.value)
    db.close()
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def sample_vehicle(auth_headers):
    plate = f"TEST-{uuid.uuid4().hex[:4].upper()}"
    res = client.post(
        "/api/v1/admin/vehicles",
        json={
            "license_plate": plate,
            "make_model": "Volvo FH16",
            "vehicle_type": "Truck",
            "capacity_kg": 12000.0
        },
        headers=auth_headers
    )
    assert res.status_code == 201
    return res.json()


@pytest.fixture
def sample_driver(auth_headers):
    db = SessionLocal()
    email = f"driver_{uuid.uuid4().hex[:6]}@fleetflow.com"
    user = User(
        email=email,
        password=hash_password("DriverPass123!"),
        full_name="John Driver",
        role=RoleEnum.Driver,
        is_verified=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    res = client.post(
        "/api/v1/admin/drivers",
        json={
            "user_id": user.user_id,
            "license_number": f"DL-{uuid.uuid4().hex[:6].upper()}"
        },
        headers=auth_headers
    )
    assert res.status_code == 201
    db.close()
    return res.json()


# ── 1. Maintenance Tests ───────────────────────────────────────────────────────

def test_maintenance_lifecycle(auth_headers, sample_vehicle):
    v_id = sample_vehicle["vehicle_id"]

    # Schedule maintenance
    today = date.today()
    next_due = today + timedelta(days=5)
    sched_payload = {
        "vehicle_id": v_id,
        "maintenance_type": "Oil Change",
        "service_date": today.isoformat(),
        "next_service_date": next_due.isoformat(),
        "cost": 150.0,
        "status": "Scheduled",
        "remarks": "Standard 10,000km oil change",
        "performed_by": "FastLube Workshop"
    }
    create_res = client.post("/api/v1/maintenance", json=sched_payload, headers=auth_headers)
    assert create_res.status_code == 201
    m_data = create_res.json()
    m_id = m_data["maintenance_id"]
    assert m_data["cost"] == 150.0
    assert m_data["is_upcoming_7_days"] is True

    # Check vehicle status was automatically set to Maintenance
    v_check = client.get(f"/api/v1/admin/vehicles", headers=auth_headers)
    target_v = next(v for v in v_check.json() if v["vehicle_id"] == v_id)
    assert target_v["status"] == "Maintenance"

    # List maintenance
    list_res = client.get("/api/v1/maintenance", headers=auth_headers)
    assert list_res.status_code == 200
    assert any(m["maintenance_id"] == m_id for m in list_res.json())

    # Check alerts endpoint
    alerts_res = client.get("/api/v1/maintenance/alerts", headers=auth_headers)
    assert alerts_res.status_code == 200
    assert "upcoming" in alerts_res.json()

    # Complete maintenance
    update_res = client.put(f"/api/v1/maintenance/{m_id}", json={"status": "Completed"}, headers=auth_headers)
    assert update_res.status_code == 200
    assert update_res.json()["status"] == "Completed"

    # Verify vehicle restored to Available
    v_check2 = client.get(f"/api/v1/admin/vehicles", headers=auth_headers)
    target_v2 = next(v for v in v_check2.json() if v["vehicle_id"] == v_id)
    assert target_v2["status"] == "Available"


# ── 2. Fuel Records & Efficiency Tests ────────────────────────────────────────

def test_fuel_logging_and_efficiency(auth_headers, sample_vehicle, sample_driver):
    v_id = sample_vehicle["vehicle_id"]
    d_id = sample_driver["driver_id"]

    fuel_payload = {
        "vehicle_id": v_id,
        "driver_id": d_id,
        "fuel_amount_liters": 80.0,
        "fuel_cost": 120.0,
        "odometer_reading": 12450.0,
        "fuel_station": "Shell Highway 10",
        "notes": "Full tank refill"
    }
    create_res = client.post("/api/v1/fuel", json=fuel_payload, headers=auth_headers)
    assert create_res.status_code == 201
    f_data = create_res.json()
    assert f_data["fuel_amount_liters"] == 80.0
    assert f_data["cost_per_liter"] == 1.50

    # List fuel logs
    list_res = client.get("/api/v1/fuel", headers=auth_headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # Check efficiency analytics
    eff_res = client.get("/api/v1/fuel/analytics/efficiency", headers=auth_headers)
    assert eff_res.status_code == 200
    assert len(eff_res.json()) >= 1


# ── 3. Notifications Tests ────────────────────────────────────────────────────

def test_notifications_feed(auth_headers):
    # Fetch notifications (some auto-created by maintenance)
    notifs_res = client.get("/api/v1/notifications", headers=auth_headers)
    assert notifs_res.status_code == 200
    notifs = notifs_res.json()
    assert isinstance(notifs, list)

    # Check unread count
    count_res = client.get("/api/v1/notifications/unread-count", headers=auth_headers)
    assert count_res.status_code == 200
    assert "unread_count" in count_res.json()

    # Mark all read
    read_all = client.post("/api/v1/notifications/mark-all-read", headers=auth_headers)
    assert read_all.status_code == 200


# ── 4. Attendance Tests ───────────────────────────────────────────────────────

def test_driver_attendance(auth_headers, sample_driver):
    d_id = sample_driver["driver_id"]
    today = date.today()

    att_payload = {
        "driver_id": d_id,
        "date": today.isoformat(),
        "status": "Present",
        "remarks": "Morning shift on time"
    }
    create_res = client.post("/api/v1/attendance", json=att_payload, headers=auth_headers)
    assert create_res.status_code == 201
    assert create_res.json()["status"] == "Present"

    # List attendance
    list_res = client.get("/api/v1/attendance", headers=auth_headers)
    assert list_res.status_code == 200

    # Driver summary
    sum_res = client.get(f"/api/v1/attendance/summary/{d_id}", headers=auth_headers)
    assert sum_res.status_code == 200
    assert sum_res.json()["present_days"] >= 1


# ── 5. Operational Analytics & Reports Tests ──────────────────────────────────

def test_analytics_and_reports_endpoints(auth_headers):
    # Fleet analytics
    fleet_res = client.get("/api/v1/analytics/fleet", headers=auth_headers)
    assert fleet_res.status_code == 200
    assert "total_vehicles" in fleet_res.json()

    # Drivers analytics
    driver_res = client.get("/api/v1/analytics/drivers", headers=auth_headers)
    assert driver_res.status_code == 200
    assert "total_drivers" in driver_res.json()

    # Logistics analytics
    log_res = client.get("/api/v1/analytics/logistics", headers=auth_headers)
    assert log_res.status_code == 200

    # Overview analytics
    over_res = client.get("/api/v1/analytics/overview", headers=auth_headers)
    assert over_res.status_code == 200

    # Reports preview
    preview_res = client.get("/api/v1/reports/preview?report_type=utilization", headers=auth_headers)
    assert preview_res.status_code == 200
    assert "headers" in preview_res.json()

    # Reports CSV export
    csv_res = client.get("/api/v1/reports/export/csv?report_type=fuel", headers=auth_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]

    # Reports PDF/HTML export
    pdf_res = client.get("/api/v1/reports/export/pdf?report_type=maintenance", headers=auth_headers)
    assert pdf_res.status_code == 200
    assert "text/html" in pdf_res.headers["content-type"]
