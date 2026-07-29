# FleetFlow - Fleet Management & Logistics Tracking Platform

FleetFlow is a full-stack fleet management application designed for tracking vehicles, drivers, shipments, and trip logistics. The project uses FastAPI for the backend API and React with Vite for the frontend dashboard interface.

---

## Project Structure

```
fleetflow/
├── Backend/                      # FastAPI Backend Service
│   ├── app/                      # Application source code
│   │   ├── core/                 # App configuration, dependencies, and security
│   │   │   ├── config.py         # Environment settings and application configuration
│   │   │   ├── security.py       # Password hashing (bcrypt) and JWT utility functions
│   │   │   └── deps.py           # Dependency injection and authentication guards
│   │   ├── crud/                 # Database operations
│   │   │   └── user.py           # User CRUD logic
│   │   ├── models/               # SQLAlchemy ORM models
│   │   │   ├── user.py           # User accounts model
│   │   │   ├── driver.py         # Driver profile model stub
│   │   │   ├── vehicle.py        # Vehicle asset model stub
│   │   │   ├── shipment.py       # Shipment model stub
│   │   │   ├── trip.py           # Trip model stub
│   │   │   ├── gps_tracking.py   # Telemetry tracking model stub
│   │   │   ├── maintenance.py    # Maintenance log model stub
│   │   │   ├── fuel_record.py    # Fuel log model stub
│   │   │   ├── notification.py   # Notification model stub
│   │   │   └── attendance.py     # Driver attendance model stub
│   │   ├── routers/              # API route definitions
│   │   │   └── auth.py           # Signup, login, and user profile endpoints
│   │   ├── schemas/              # Pydantic data schemas
│   │   │   └── user.py           # User request/response schemas and JWT payloads
│   │   ├── database.py           # Database engine connection setup
│   │   └── main.py               # FastAPI application setup and middleware
│   ├── alembic/                  # Database migration scripts
│   ├── tests/                    # Backend test suite
│   │   └── test_auth.py          # Authentication tests
│   ├── alembic.ini               # Alembic configuration
│   ├── requirements.txt          # Python dependencies
│   └── .env                      # Environment configuration
│
└── frontend/                     # React Frontend Application
    ├── src/
    │   ├── api/                  # Axios HTTP client configuration
    │   │   └── axios.js          # Axios instance with JWT bearer interceptor
    │   ├── components/           # UI components
    │   │   └── auth/             # Login and signup forms
    │   ├── context/              # React Context state management
    │   │   └── AuthContext.jsx   # Global authentication state
    │   ├── pages/                # Page components
    │   │   ├── Login.jsx         # Login page
    │   │   ├── Signup.jsx        # Registration page
    │   │   └── Dashboard.jsx     # Fleet management dashboard
    │   ├── routes/               # Navigation components
    │   │   └── ProtectedRoute.jsx# Auth route guard
    │   ├── App.jsx               # Main application component
    │   ├── main.jsx              # React DOM render entry point
    │   └── index.css             # Base styles and theme configuration
    ├── package.json              # NPM dependencies and scripts
    ├── vite.config.js            # Vite bundler configuration
    └── .env                      # Frontend environment configuration
```

---

## Tech Stack

### Backend
- **Framework**: FastAPI
- **Database**: SQLite (default for local development) / PostgreSQL with SQLAlchemy 2.0 ORM
- **Migrations**: Alembic
- **Authentication**: JWT (`python-jose`) with bcrypt password hashing (`passlib`)
- **Validation**: Pydantic V2 and `pydantic-settings`
- **Testing**: Pytest and `httpx`

### Frontend
- **Framework**: React 18 with Vite
- **Routing**: React Router DOM v6
- **State Management**: React Context API
- **HTTP Client**: Axios (configured with JWT interceptors)
- **Styling**: Vanilla CSS with flex/grid layouts and glassmorphism styling

---

## Implemented Features (Milestone 1)

1. **Authentication System**:
   - Account registration with role assignment (Admin, FleetManager, Driver, Dispatcher).
   - User authentication issuing signed JWT access tokens.
   - Protected endpoint authorization via Bearer tokens.
2. **Database Schema**:
   - `users` table configured with UUID primary keys.
   - Database model stubs for drivers, vehicles, shipments, trips, GPS tracking, maintenance, fuel logs, notifications, and attendance.
3. **Frontend Dashboard & Auth**:
   - Registration and login forms connected to the backend API.
   - Route protection redirecting unauthenticated users to login.
   - Session storage in `localStorage` with automatic token attachment on outgoing API calls.

---

## Running Locally

### Backend Setup

1. Open a terminal and move to the `Backend` folder:
   ```bash
   cd Backend
   ```

2. Create and activate a virtual environment:
   ```bash
   # On Windows
   python -m venv venv
   venv\Scripts\activate

   # On Linux/macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the server using Uvicorn:
   ```bash
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

5. Access the API documentation in your browser:
   - Swagger UI: `http://127.0.0.1:8000/docs`
   - ReDoc: `http://127.0.0.1:8000/redoc`

6. Run automated backend tests:
   ```bash
   python -m pytest tests/test_auth.py
   ```

---

### Frontend Setup

1. Open a terminal and move to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open `http://127.0.0.1:5173` in your browser.

---

## API Endpoint Overview

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API status check | No |
| `POST` | `/auth/signup` | Create a new user account | No |
| `POST` | `/auth/login` | Authenticate user and return JWT token | No |
| `POST` | `/auth/login/oauth` | OAuth2 form login endpoint | No |
| `GET` | `/auth/me` | Fetch profile of the logged-in user | Yes (Bearer Token) |
