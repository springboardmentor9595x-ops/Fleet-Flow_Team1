from datetime import datetime, timedelta
from app.celery_app import celery_app
from app.database import SessionLocal
from app.models.shipment import Shipment
from app.models.notification import Notification


@celery_app.task(name="app.tasks.shipments.check_delayed_shipments")
def check_delayed_shipments():
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        # Find shipments where expected delivery time has passed or in transit > 24 hours
        overdue = db.query(Shipment).filter(
            Shipment.status == "In Transit",
            Shipment.expected_delivery_time < now
        ).all()

        for shipment in overdue:
            shipment.status = "Delayed"
            print(f"[SHIPMENT ALERT] Shipment {shipment.tracking_number} marked as Delayed")

            # Create notification
            existing_notif = db.query(Notification).filter(
                Notification.reference_id == shipment.shipment_id,
                Notification.type == "DELAY"
            ).first()
            if not existing_notif:
                notif = Notification(
                    title=f"Shipment Delayed: {shipment.tracking_number}",
                    message=f"Shipment {shipment.tracking_number} (From {shipment.source} to {shipment.destination}) has exceeded expected delivery window.",
                    type="DELAY",
                    severity="WARNING",
                    reference_id=shipment.shipment_id,
                    target_role="Dispatcher"
                )
                db.add(notif)

        db.commit()
        return f"Checked shipments — {len(overdue)} marked Delayed"
    finally:
        db.close()
