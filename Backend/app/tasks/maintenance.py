from datetime import date, timedelta
from app.celery_app import celery_app
from app.database import SessionLocal
from app.models.maintenance import VehicleMaintenance
from app.models.vehicle import Vehicle
from app.models.notification import Notification


@celery_app.task(name="app.tasks.maintenance.check_maintenance_alerts")
def check_maintenance_alerts():
    db = SessionLocal()
    try:
        today = date.today()
        upcoming_cutoff = today + timedelta(days=7)

        # Overdue maintenance
        overdue = db.query(VehicleMaintenance).filter(
            VehicleMaintenance.next_service_date < today,
            VehicleMaintenance.status != "Completed"
        ).all()

        for record in overdue:
            vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == record.vehicle_id).first()
            plate = vehicle.license_plate if vehicle else record.vehicle_id
            print(f"[MAINTENANCE ALERT - OVERDUE] Vehicle {plate} is overdue for {record.maintenance_type} since {record.next_service_date}")

            # Check if notification already exists to avoid duplication
            existing_notif = db.query(Notification).filter(
                Notification.reference_id == record.maintenance_id,
                Notification.type == "MAINTENANCE",
                Notification.severity == "CRITICAL"
            ).first()
            if not existing_notif:
                notif = Notification(
                    title=f"OVERDUE SERVICE: {plate}",
                    message=f"Vehicle {plate} requires {record.maintenance_type}. Due date {record.next_service_date} has passed.",
                    type="MAINTENANCE",
                    severity="CRITICAL",
                    reference_id=record.maintenance_id,
                    target_role="FleetManager"
                )
                db.add(notif)

        # Upcoming maintenance
        due_soon = db.query(VehicleMaintenance).filter(
            VehicleMaintenance.next_service_date >= today,
            VehicleMaintenance.next_service_date <= upcoming_cutoff,
            VehicleMaintenance.status != "Completed"
        ).all()

        for record in due_soon:
            vehicle = db.query(Vehicle).filter(Vehicle.vehicle_id == record.vehicle_id).first()
            plate = vehicle.license_plate if vehicle else record.vehicle_id
            print(f"[MAINTENANCE ALERT - UPCOMING] Vehicle {plate} due for {record.maintenance_type} by {record.next_service_date}")

            existing_notif = db.query(Notification).filter(
                Notification.reference_id == record.maintenance_id,
                Notification.type == "MAINTENANCE",
                Notification.severity == "WARNING"
            ).first()
            if not existing_notif:
                notif = Notification(
                    title=f"Service Due Soon: {plate}",
                    message=f"Vehicle {plate} is scheduled for {record.maintenance_type} on {record.next_service_date}.",
                    type="MAINTENANCE",
                    severity="WARNING",
                    reference_id=record.maintenance_id,
                    target_role="FleetManager"
                )
                db.add(notif)

        db.commit()
        return f"Checked maintenance — {len(overdue)} overdue, {len(due_soon)} upcoming alerts processed"
    finally:
        db.close()
