from sqlalchemy.orm import Session
from app.models.vehicle import Vehicle

def create_vehicle(db: Session, registration_number, vehicle_type, brand, model, manufacture_year, fuel_type, capacity, assigned_driver_id):
    vehicle = Vehicle(
        registration_number=registration_number,
        vehicle_type=vehicle_type,
        brand=brand,
        model=model,
        manufacture_year=manufacture_year,
        fuel_type=fuel_type,
        capacity=capacity,
        assigned_driver_id=assigned_driver_id,
    )
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle

def get_vehicles(db: Session):
    return db.query(Vehicle).all()

def get_vehicle_by_registration(db: Session, registration_number: str):
    return db.query(Vehicle).filter(Vehicle.registration_number == registration_number).first()