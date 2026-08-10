from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, shipments, trips, websocket_gps, admin
from app.database import engine, Base
import app.models  # Ensure all SQLAlchemy models are registered

# Create database tables automatically
Base.metadata.create_all(bind=engine)

app = FastAPI(title="FleetFlow API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication endpoints
app.include_router(auth.router)

# Milestone 2 API Routers
app.include_router(shipments.router, prefix="/api/v1")
app.include_router(trips.router, prefix="/api/v1")
app.include_router(websocket_gps.router)

# Admin panel (vehicles, drivers, history cleanup)
app.include_router(admin.router)

@app.get("/")
def root():
    return {"message": "FleetFlow API running", "milestone": 2}
