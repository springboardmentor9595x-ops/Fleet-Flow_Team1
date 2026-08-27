from typing import List, Optional, Dict, Any
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from app.models.maintenance import VehicleMaintenance
from app.models.vehicle import Vehicle
from app.models.notification import Notification
from app.schemas.maintenance import MaintenanceCreate, MaintenanceUpdate


def create_maintenance(db: Session, m_in: MaintenanceCreate) -> VehicleMaintenance:
    record = VehicleMaintenance(
        vehicle_id=m_in.vehicle_id,
        maintenance_type=m_in.maintenance_type,
        service_date=m_in.service_date,
        next_service_date=m_in.next_service_date,
        cost=m_in.cost,
        status=m_in.status,
        remarks=m_in.remarks,
        performed_by=m_in.performed_by,
    )
    db.add(record)

    # Automatically set vehicle status to Maintenance if Scheduled or In Progress
    vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == m_in.vehicle_id).first()
    if vehicle and m_in.status in ["Scheduled", "In Progress"]:
        vehicle.status = "Maintenance"

    # Create notification for Fleet Manager and Admin
    veh_label = vehicle.license_plate if vehicle else m_in.vehicle_id
    notif = Notification(
        title=f"Maintenance Scheduled: {veh_label}",
        message=f"{m_in.maintenance_type} scheduled for {m_in.service_date}. Next due: {m_in.next_service_date}.",
        type="MAINTENANCE",
        severity="INFO",
        reference_id=record.maintenance_id,
        target_role="FleetManager"
    )
    db.add(notif)

    db.commit()
    db.refresh(record)
    return record


def get_maintenance_by_id(db: Session, maintenance_id: str) -> Optional[VehicleMaintenance]:
    return db.query(VehicleMaintenance).filter(VehicleMaintenance.maintenance_id == maintenance_id).first()


def list_maintenance(
    db: Session,
    vehicle_id: Optional[str] = None,
    status: Optional[str] = None
) -> List[VehicleMaintenance]:
    q = db.query(VehicleMaintenance)
    if vehicle_id:
        q = q.filter(VehicleMaintenance.vehicle_id == vehicle_id)
    if status:
        q = q.filter(VehicleMaintenance.status == status)
    return q.order_by(VehicleMaintenance.service_date.desc()).all()


def update_maintenance(
    db: Session,
    maintenance_id: str,
    update_data: Dict[str, Any]
) -> Optional[VehicleMaintenance]:
    record = get_maintenance_by_id(db, maintenance_id)
    if not record:
        return None

    prev_status = record.status
    for k, v in update_data.items():
        if v is not None:
            setattr(record, k, v)

    # If completed, check if vehicle can be restored to Available
    if record.status == "Completed" and prev_status != "Completed":
        vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == record.vehicle_id).first()
        if vehicle and vehicle.status == "Maintenance":
            vehicle.status = "Available"

        # Notification on completion
        notif = Notification(
            title=f"Maintenance Completed: {vehicle.license_plate if vehicle else record.vehicle_id}",
            message=f"{record.maintenance_type} completed successfully. Cost: ${record.cost:.2f}.",
            type="MAINTENANCE",
            severity="INFO",
            reference_id=record.maintenance_id,
            target_role="FleetManager"
        )
        db.add(notif)

    db.commit()
    db.refresh(record)
    return record


def delete_maintenance(db: Session, maintenance_id: str) -> bool:
    record = get_maintenance_by_id(db, maintenance_id)
    if not record:
        return False
    
    # Restore vehicle status if needed
    vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == record.vehicle_id).first()
    if vehicle and vehicle.status == "Maintenance":
        vehicle.status = "Available"

    db.delete(record)
    db.commit()
    return True


def get_upcoming_and_overdue_maintenance(db: Session) -> Dict[str, List[VehicleMaintenance]]:
    today = date.today()
    cutoff_upcoming = today + timedelta(days=7)

    overdue = db.query(VehicleMaintenance).filter(
        VehicleMaintenance.next_service_date < today,
        VehicleMaintenance.status != "Completed"
    ).all()

    upcoming = db.query(VehicleMaintenance).filter(
        VehicleMaintenance.next_service_date >= today,
        VehicleMaintenance.next_service_date <= cutoff_upcoming,
        VehicleMaintenance.status != "Completed"
    ).all()

    return {"overdue": overdue, "upcoming": upcoming}
