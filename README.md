# 🚛 FleetFlow Enterprise Fleet Management & Logistics Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-3.0.0-009688.svg?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg?style=for-the-badge&logo=react)](https://react.dev)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00.svg?style=for-the-badge&logo=sqlalchemy)](https://www.sqlalchemy.org)
[![Celery](https://img.shields.io/badge/Celery-5.3-37814A.svg?style=for-the-badge&logo=celery)](https://docs.celeryq.dev)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D.svg?style=for-the-badge&logo=redis)](https://redis.io)

FleetFlow is an end-to-end, production-ready fleet management, live telemetry, and logistics routing platform built with **FastAPI, React (Vite + TailwindCSS), SQLAlchemy, WebSockets, OSRM dynamic routing, and Celery background workers**.

---

## 🎯 Milestones Completion Matrix

| Milestone | Scope & Core Deliverables | Status |
|---|---|---|
| **Milestone 1** | **Database Schema, JWT Auth & RBAC**: 10 tables registered; bcrypt hashing; 4 roles (`Admin`, `FleetManager`, `Dispatcher`, `Driver`); vehicle registration CRUD & monitoring. | ✅ **100% Complete** |
| **Milestone 2** | **Shipments, Multi-Route OSRM & Live GPS**: Status lifecycle (`Created` $\to$ `Assigned` $\to$ `In Transit` $\to$ `Delivered`); WebSockets streaming (`/ws/gps`); OSRM routing (`Fastest`, `Shortest`, `Traffic Avoidance`, `Fuel Efficient`); Leaflet live map. | ✅ **100% Complete** |
| **Milestone 3** | **Maintenance, Drivers, Fuel & Analytics**: Service scheduling & auto vehicle status switching (`Maintenance` $\leftrightarrow$ `Available`); Celery alerts for 7-day upcoming & overdue services; Fuel refill logs & $\text{km/L}$ efficiency engine; Fleet utilization % & driver mileage metrics. | ✅ **100% Complete** |
| **Milestone 4** | **Notifications, Reports & Attendance**: Role-scoped notification center (bell + unread badge); On-demand PDF/HTML & CSV Excel report exports; Driver daily check-in & shift attendance tracking. | ✅ **100% Complete** |

---

## 🔐 Role-Based Permission Matrix

| Feature / Action | Admin | Fleet Manager | Dispatcher | Driver |
|---|:---:|:---:|:---:|:---:|
| **Manage Users & Role Approvals** | ✅ | ❌ | ❌ | ❌ |
| **Register & Edit Vehicles** | ✅ | ✅ | ❌ *(View only)* | ❌ *(View own)* |
| **Create & Update Shipments** | ✅ | ✅ | ✅ | ❌ |
| **Schedule & Execute Trips** | ✅ | ✅ | ✅ | ✅ *(Own only)* |
| **Multi-Route Optimization (OSRM)** | ✅ | ✅ | ✅ | ✅ |
| **Live Telemetry & GPS Stream** | ✅ | ✅ | ✅ | ✅ *(Own trip)* |
| **Schedule / Complete Maintenance** | ✅ | ✅ | ❌ *(View only)* | ❌ *(View own)* |
| **Log Fuel Refills & View Mileage** | ✅ | ✅ | ❌ | ✅ *(Own vehicle)* |
| **Record Driver Attendance** | ✅ | ✅ | ❌ *(View only)* | ✅ *(Self check-in)* |
| **Operational & Fleet Analytics** | ✅ | ✅ | ✅ *(Logistics)* | ❌ |
| **Generate & Export Reports (CSV/PDF)** | ✅ | ✅ | ✅ *(Delivery)* | ✅ *(Own stats)* |

---

## 🗄️ Database Architecture (10 Tables)

```
fleetflow.db / PostgreSQL
├── users                 (user_id, full_name, email, password, phone, role, is_verified)
├── drivers               (driver_id, user_id, assigned_vehicle_id, license_number, experience_years, status)
├── vehicles              (vehicle_id, license_plate, make_model, vehicle_type, capacity_kg, fuel_type, status, odometer)
├── shipments             (shipment_id, tracking_number, source, destination, customer_name, weight, status, vehicle_id, driver_id)
├── trips                 (trip_id, vehicle_id, driver_id, shipment_id, route_type, distance_km, duration, status)
├── gps_tracking          (tracking_id, vehicle_id, latitude, longitude, speed_kmh, recorded_time)
├── vehicle_maintenance   (maintenance_id, vehicle_id, maintenance_type, service_date, next_service_date, cost, status)
├── fuel_records          (fuel_id, vehicle_id, driver_id, fuel_amount_liters, fuel_cost, odometer, refill_date)
├── notifications         (notification_id, user_id, target_role, title, message, type, severity, is_read)
└── attendance            (attendance_id, driver_id, date, status, check_in_time, check_out_time, marked_by)
```

---

## 🚀 Quick Start Guide

### 1. Backend Setup & Tests
```bash
cd fleetflow/Backend

# Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run full automated test suite (10/10 passing)
python -m pytest tests/

# Launch FastAPI Server
uvicorn app.main:app --reload --port 8000
```
* **Swagger API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Celery Worker & Scheduler (Background Alerts)
```bash
# Terminal A: Start Redis (Docker)
docker run -d --name fleetflow-redis -p 6379:6379 redis:7-alpine

# Terminal B: Start Celery Worker (On Windows add --pool=solo)
celery -A app.celery_app worker --loglevel=info --pool=solo

# Terminal C: Start Celery Beat Scheduler (Recurring alert checks)
celery -A app.celery_app beat --loglevel=info
```

### 3. Frontend Setup
```bash
cd fleetflow/frontend

# Install dependencies
npm install

# Run Vite development server
npm run dev
```
* **Frontend App**: [http://localhost:5173](http://localhost:5173)

---

## 📡 REST API Reference

### Authentication & Users
* `POST /auth/signup` — Register new user account.
* `POST /auth/verify-otp` — Verify email OTP.
* `POST /auth/login` — OAuth2 Password token generation.
* `GET /auth/me` — Current authenticated user profile.
* `DELETE /auth/me` — Permanent account deletion.

### Shipments & Live Telemetry
* `GET /api/v1/shipments` — Scoped shipment list.
* `POST /api/v1/shipments` — Create shipment.
* `PATCH /api/v1/shipments/{id}/status` — Progress status (`Created` $\to$ `Assigned` $\to$ `In Transit` $\to$ `Delivered`).
* `WS /ws/gps` — Persistent WebSockets GPS streaming.

### Routing & Trips
* `GET /api/v1/trips/route-options` — OSRM calculation for `fastest`, `shortest`, `traffic_avoidance`, `fuel_efficient`.
* `POST /api/v1/trips` — Schedule trip with selected route mode.
* `PATCH /api/v1/trips/{id}/start` — Start trip (locks vehicle & driver to `In Transit`).
* `PATCH /api/v1/trips/{id}/end` — End trip (marks shipment `Delivered`, frees vehicle to `Available`).

### Maintenance & Fuel
* `GET /api/v1/maintenance` — List maintenance records with overdue/upcoming indicators.
* `GET /api/v1/maintenance/alerts` — Active 7-day upcoming & overdue alerts.
* `POST /api/v1/maintenance` — Schedule maintenance (auto-switches vehicle to `Maintenance`).
* `PUT /api/v1/maintenance/{id}` — Complete maintenance (auto-restores vehicle to `Available`).
* `POST /api/v1/fuel` — Log fuel refill.
* `GET /api/v1/fuel/analytics/efficiency` — Vehicle mileage & $\text{km/L}$ fuel efficiency rankings.

### Notifications, Attendance & Analytics
* `GET /api/v1/notifications` — Role-filtered in-app alert feed.
* `PATCH /api/v1/notifications/{id}/read` — Mark notification as read.
* `POST /api/v1/attendance` — Log driver attendance or self check-in.
* `GET /api/v1/analytics/overview` — Full system telemetry, utilization %, and spend analytics.
* `GET /api/v1/reports/preview` — Tabular report preview with KPI summary.
* `GET /api/v1/reports/export/csv` — Download Excel CSV report.
* `GET /api/v1/reports/export/pdf` — Print-ready styled HTML/PDF report.

---

## 📄 License
Distributed under the **MIT License**.
