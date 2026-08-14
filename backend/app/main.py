from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app import models  # register ALL models so all 10 tables are created
from app.routers import auth, vehicles, drivers, shipments, gps, routes

app = FastAPI(title="FleetFlow API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(vehicles.router, prefix="/vehicles", tags=["Vehicles"])
app.include_router(drivers.router, prefix="/drivers", tags=["Drivers"])
app.include_router(shipments.router, prefix="/shipments", tags=["Shipments"])
app.include_router(gps.router, prefix="/gps", tags=["GPS Tracking"])
app.include_router(routes.router, prefix="/routes", tags=["Route Planning"])

@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)

@app.get("/")
def root():
    return {"message": "FleetFlow API running"}