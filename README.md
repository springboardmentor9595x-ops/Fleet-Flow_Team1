# 🚚 FleetFlow — Fleet Management & Logistics Tracking Platform

FleetFlow is a modern, full-stack Fleet Management and Logistics Tracking Platform built using **FastAPI** for the backend API and **React + Vite** for the interactive web frontend.

---

## 📁 Repository Directory Structure

```text
fleetflow/
├── Backend/                      # Python FastAPI Backend Service
│   ├── app/                      # Core Application Source Code
│   │   ├── core/                 # App Security, Configuration & Dependencies
│   │   │   ├── config.py         # Pydantic Settings & Environment Variables
│   │   │   ├── security.py       # Password Hashing (bcrypt) & JWT Token Utils
│   │   │   └── deps.py           # FastAPI Dependencies & JWT Authentication Guard
│   │   ├── crud/                 # Database Query Logic (Create, Read, Update)
│   │   │   └── user.py           # User Database Operations
│   │   ├── models/               # SQLAlchemy Database Domain Models
│   │   │   ├── user.py           # Primary User Model (Admin, Manager, Driver, Dispatcher)
│   │   │   ├── driver.py         # Driver Domain Stub Model
│   │   │   ├── vehicle.py        # Vehicle Domain Stub Model
│   │   │   ├── shipment.py       # Shipment Domain Stub Model
│   │   │   ├── trip.py           # Trip Domain Stub Model
│   │   │   ├── gps_tracking.py   # Telemetry GPS Stub Model
│   │   │   ├── maintenance.py    # Vehicle Maintenance Stub Model
│   │   │   ├── fuel_record.py    # Fuel & Refuel Record Stub Model
│   │   │   ├── notification.py   # System Notification Stub Model
│   │   │   └── attendance.py     # Driver Attendance Stub Model
│   │   ├── routers/              # API Endpoint Route Controllers
│   │   │   └── auth.py           # Signup, Login & Me Auth Routes
│   │   ├── schemas/              # Pydantic Request & Response Validation Schemas
│   │   │   └── user.py           # User DTO Schemas & JWT Token Payload
│   │   ├── database.py           # SQLAlchemy Engine & Session Setup
│   │   └── main.py               # FastAPI App Initialization, CORS & Router Mounts
│   ├── alembic/                  # Database Migration Scripts
│   ├── tests/                    # Automated Test Suites
│   │   └── test_auth.py          # Auth Endpoint & JWT Integration Tests
│   ├── alembic.ini               # Alembic Configuration File
│   ├── requirements.txt          # Python Package Dependencies
│   └── .env                      # Backend Environment Variables
│
└── frontend/                     # React + Vite Frontend Application
    ├── src/
    │   ├── api/                  # Axios HTTP Client Configuration
    │   │   └── axios.js          # Axios Instance with JWT Request Interceptor
    │   ├── components/           # Reusable UI Components
    │   │   └── auth/             # LoginForm & SignupForm Components
    │   ├── context/              # React Context State Management
    │   │   └── AuthContext.jsx   # Global Auth Provider (User, Token, Session)
    │   ├── pages/                # Page Views
    │   │   ├── Login.jsx         # Login Screen
    │   │   ├── Signup.jsx        # User Registration Screen
    │   │   └── Dashboard.jsx     # Protected Fleet Management Dashboard
    │   ├── routes/               # Navigation Guarding
    │   │   └── ProtectedRoute.jsx# Auth Route Guard Component
    │   ├── App.jsx               # Main React Application Component & Router
    │   ├── main.jsx              # React Entrypoint
    │   └── index.css             # Glassmorphism & Custom CSS Utility Tokens
    ├── public/                   # Static Assets
    ├── package.json              # NPM Package Dependencies
    ├── vite.config.js            # Vite Build & Server Config
    └── .env                      # Frontend Environment Variables
```

---

## 🛠️ Technology Stack

### Backend Framework & Libraries
- **Language**: Python 3.12+
- **Web Framework**: [FastAPI](https://fastapi.tiangolo.com/)
- **ORM & Database**: [SQLAlchemy 2.0](https://www.sqlalchemy.org/) with SQLite / PostgreSQL
- **Database Migrations**: [Alembic](https://alembic.sqlalchemy.org/)
- **Authentication**: JWT (`python-jose` with `HS256`) + Password Hashing (`passlib` with `bcrypt`)
- **Data Validation**: [Pydantic V2](https://docs.pydantic.dev/) & `pydantic-settings`
- **Testing**: [Pytest](https://docs.pytest.org/) & `httpx`

### Frontend Framework & Libraries
- **UI Core**: React 18 + Vite
- **Routing**: React Router DOM v6
- **State Management**: React Context API (`AuthContext`)
- **HTTP Client**: Axios with JWT automatic Bearer token interceptor
- **Icons & Styling**: Lucide React + Glassmorphism Vanilla CSS Design Tokens

---

## ✨ Features Implemented (Milestone 1)

1. **JWT Authentication & Authorization**:
   - User Signup (`POST /auth/signup`) with role selection (`Admin`, `FleetManager`, `Driver`, `Dispatcher`).
   - User Login (`POST /auth/login` and `POST /auth/login/oauth`).
   - Bearer Token Session Guard (`GET /auth/me`) requiring authenticated JWT.
2. **Database Schema & Models**:
   - `users` table with UUID primary keys and role enums.
   - 9 domain stub models finalized for future milestones (Drivers, Vehicles, Shipments, Trips, Telemetry, Maintenance, Fuel, Notifications, Attendance).
3. **Frontend Authentication Flow**:
   - Responsive Glassmorphism UI for Registration and Login screens.
   - Route guarding using `<ProtectedRoute />`.
   - Token persistence via `localStorage` and dynamic Axios header injection.

---

## 🚀 Getting Started

### 1. Backend Setup

```bash
# Navigate to Backend directory
cd Backend

# Create a virtual environment
python -m venv venv

# Activate virtual environment
# On Windows (PowerShell):
venv\Scripts\activate
# On Linux / macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI Uvicorn Server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **API Base URL**: `http://127.0.0.1:8000`
- **Interactive Swagger Docs**: `http://127.0.0.1:8000/docs`
- **ReDoc Docs**: `http://127.0.0.1:8000/redoc`

#### Running Backend Tests
```bash
python -m pytest tests/test_auth.py
```

---

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install Node modules
npm install

# Start Vite Development Server
npm run dev
```

- **Frontend App URL**: `http://127.0.0.1:5173`

---

## 📡 API Reference Summary

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/` | Health check endpoint | ❌ No |
| `POST` | `/auth/signup` | Register a new user account | ❌ No |
| `POST` | `/auth/login` | Authenticate user and issue JWT token | ❌ No |
| `POST` | `/auth/login/oauth` | OAuth2 form login for Swagger UI | ❌ No |
| `GET` | `/auth/me` | Fetch authenticated user profile | 🔒 Yes (Bearer JWT) |
