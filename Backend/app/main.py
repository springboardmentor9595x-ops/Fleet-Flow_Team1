from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import (
    auth, shipments, trips, websocket_gps, admin,
    maintenance, fuel, notifications, attendance, analytics, reports
)
from app.database import engine, Base
import app.models  # Ensure all SQLAlchemy models are registered

# Create database tables automatically
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="FleetFlow API",
    description="Enterprise Fleet Management, Live GPS Tracking, Maintenance & Operational Logistics Platform",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication endpoints
app.include_router(auth.router)

# Milestone 2: Shipments, Trips & Telemetry
app.include_router(shipments.router, prefix="/api/v1")
app.include_router(trips.router, prefix="/api/v1")
app.include_router(websocket_gps.router)

# Milestone 3 & 4: Maintenance, Fuel, Driver Attendance, Notifications, Analytics & Reports
app.include_router(maintenance.router, prefix="/api/v1")
app.include_router(fuel.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(attendance.router, prefix="/api/v1")
app.include_router(analytics.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")

# Admin panel (vehicles, drivers, history cleanup)
app.include_router(admin.router)


@app.get("/")
def root():
    return {
        "message": "FleetFlow Enterprise API running",
        "milestones_completed": [1, 2, 3, 4],
        "version": "3.0.0"
    }
