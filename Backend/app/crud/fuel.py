from typing import List, Optional, Dict, Any
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.fuel_record import FuelRecord
from app.models.vehicle import Vehicle
from app.models.trip import Trip
from app.schemas.fuel import FuelRecordCreate, FuelRecordUpdate, FuelEfficiencySummary


def create_fuel_record(db: Session, f_in: FuelRecordCreate) -> FuelRecord:
    cost_per_l = f_in.cost_per_liter
    if cost_per_l is None and f_in.fuel_amount_liters > 0:
        cost_per_l = round(f_in.fuel_cost / f_in.fuel_amount_liters, 2)

    record = FuelRecord(
        vehicle_id=f_in.vehicle_id,
        driver_id=f_in.driver_id,
        fuel_amount_liters=f_in.fuel_amount_liters,
        fuel_cost=f_in.fuel_cost,
        cost_per_liter=cost_per_l,
        odometer_reading=f_in.odometer_reading,
        refill_date=f_in.refill_date or datetime.utcnow(),
        fuel_station=f_in.fuel_station,
        notes=f_in.notes,
    )
    db.add(record)

    # Update vehicle's current odometer if provided
    if f_in.odometer_reading:
        vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == f_in.vehicle_id).first()
        if vehicle and f_in.odometer_reading > (vehicle.current_odometer or 0.0):
            vehicle.current_odometer = f_in.odometer_reading

    db.commit()
    db.refresh(record)
    return record


def list_fuel_records(
    db: Session,
    vehicle_id: Optional[str] = None,
    driver_id: Optional[str] = None
) -> List[FuelRecord]:
    q = db.query(FuelRecord)
    if vehicle_id:
        q = q.filter(FuelRecord.vehicle_id == vehicle_id)
    if driver_id:
        q = q.filter(FuelRecord.driver_id == driver_id)
    return q.order_by(FuelRecord.refill_date.desc()).all()


def get_fuel_record_by_id(db: Session, fuel_id: str) -> Optional[FuelRecord]:
    return db.query(FuelRecord).filter(FuelRecord.fuel_id == fuel_id).first()


def update_fuel_record(db: Session, fuel_id: str, update_data: Dict[str, Any]) -> Optional[FuelRecord]:
    record = get_fuel_record_by_id(db, fuel_id)
    if not record:
        return None
    for k, v in update_data.items():
        if v is not None:
            setattr(record, k, v)
    if record.fuel_amount_liters > 0:
        record.cost_per_liter = round(record.fuel_cost / record.fuel_amount_liters, 2)
    db.commit()
    db.refresh(record)
    return record


def delete_fuel_record(db: Session, fuel_id: str) -> bool:
    record = get_fuel_record_by_id(db, fuel_id)
    if not record:
        return False
    db.delete(record)
    db.commit()
    return True


def get_fleet_fuel_efficiency_analytics(db: Session) -> List[FuelEfficiencySummary]:
    vehicles = db.query(Vehicle).all()
    summaries = []

    for v in vehicles:
        fuel_records = db.query(FuelRecord).filter(FuelRecord.vehicle_id == v.vehicle_id).all()
        total_liters = sum(r.fuel_amount_liters for r in fuel_records)
        total_cost = sum(r.fuel_cost for r in fuel_records)
        refill_count = len(fuel_records)

        # Distance driven from completed trips
        completed_trips = db.query(Trip).filter(
            Trip.vehicle_id == v.vehicle_id,
            Trip.status == "Completed"
        ).all()
        trip_distance_km = sum(t.distance_km or 0.0 for t in completed_trips)

        # Fallback to odometer if trip distance is zero
        total_dist = trip_distance_km if trip_distance_km > 0 else (v.current_odometer or 0.0)

        avg_km_l = round(total_dist / total_liters, 2) if total_liters > 0 else 0.0
        cost_km = round(total_cost / total_dist, 2) if total_dist > 0 else 0.0

        summaries.append(
            FuelEfficiencySummary(
                vehicle_id=v.vehicle_id,
                license_plate=v.license_plate,
                total_fuel_liters=round(total_liters, 2),
                total_fuel_cost=round(total_cost, 2),
                total_distance_km=round(total_dist, 2),
                average_km_per_liter=avg_km_l,
                cost_per_km=cost_km,
                refill_count=refill_count,
            )
        )
    return summaries
