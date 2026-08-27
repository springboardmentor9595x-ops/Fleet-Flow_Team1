import io
import csv
from datetime import datetime, date
from typing import Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.models.user import User
from app.models.shipment import Shipment
from app.models.trip import Trip
from app.models.maintenance import VehicleMaintenance
from app.models.fuel_record import FuelRecord
from app.models.attendance import Attendance


def generate_report_data(
    db: Session,
    report_type: str,
    start_date: date = None,
    end_date: date = None
) -> Tuple[List[str], List[List[Any]], Dict[str, Any]]:
    """
    Builds tabular rows and summary KPIs for any report type.
    """
    if report_type == "utilization":
        headers = ["Vehicle Plate", "Make/Model", "Type", "Capacity (kg)", "Status", "Current Odometer (km)"]
        vehicles = db.query(Vehicle).all()
        rows = [
            [v.license_plate, v.make_model, v.vehicle_type, v.capacity_kg, v.status, v.current_odometer or 0.0]
            for v in vehicles
        ]
        active = sum(1 for v in vehicles if v.status in ["Assigned", "In Transit"])
        summary = {
            "Total Fleet Size": len(vehicles),
            "Active Vehicles": active,
            "Utilization Rate": f"{round((active/len(vehicles))*100, 1)}%" if vehicles else "0%"
        }
        return headers, rows, summary

    elif report_type == "fuel":
        headers = ["Refill Date", "Vehicle Plate", "Fuel (L)", "Cost ($)", "$ / Liter", "Odometer (km)", "Station"]
        q = db.query(FuelRecord)
        if start_date:
            q = q.filter(FuelRecord.refill_date >= datetime.combine(start_date, datetime.min.time()))
        if end_date:
            q = q.filter(FuelRecord.refill_date <= datetime.combine(end_date, datetime.max.time()))
        records = q.order_by(FuelRecord.refill_date.desc()).all()

        rows = []
        for r in records:
            v = db.query(Vehicle).filter(Vehicle.vehicle_id == r.vehicle_id).first()
            plate = v.license_plate if v else r.vehicle_id
            rows.append([
                r.refill_date.strftime("%Y-%m-%d %H:%M"),
                plate,
                r.fuel_amount_liters,
                f"${r.fuel_cost:.2f}",
                f"${r.cost_per_liter:.2f}" if r.cost_per_liter else "N/A",
                r.odometer_reading or "N/A",
                r.fuel_station or "N/A"
            ])
        total_liters = sum(r.fuel_amount_liters for r in records)
        total_cost = sum(r.fuel_cost for r in records)
        summary = {
            "Total Fuel Refilled": f"{round(total_liters, 1)} Liters",
            "Total Expenditure": f"${round(total_cost, 2)}",
            "Average Cost/L": f"${round(total_cost/total_liters, 2)}" if total_liters > 0 else "$0.00"
        }
        return headers, rows, summary

    elif report_type == "delivery":
        headers = ["Tracking #", "Customer", "Source", "Destination", "Status", "Created At", "Weight (kg)"]
        q = db.query(Shipment)
        if start_date:
            q = q.filter(Shipment.created_at >= datetime.combine(start_date, datetime.min.time()))
        if end_date:
            q = q.filter(Shipment.created_at <= datetime.combine(end_date, datetime.max.time()))
        records = q.order_by(Shipment.created_at.desc()).all()

        rows = [
            [s.tracking_number, s.customer_name or "N/A", s.source, s.destination, s.status, s.created_at.strftime("%Y-%m-%d"), s.shipment_weight]
            for s in records
        ]
        delivered = sum(1 for s in records if s.status == "Delivered")
        delayed = sum(1 for s in records if s.status == "Delayed")
        summary = {
            "Total Shipments": len(records),
            "Delivered On Time": delivered,
            "Delayed": delayed,
            "Success Rate": f"{round((delivered/len(records))*100, 1)}%" if records else "100%"
        }
        return headers, rows, summary

    elif report_type == "maintenance":
        headers = ["Service Date", "Vehicle Plate", "Maintenance Type", "Cost ($)", "Status", "Next Due", "Technician"]
        records = db.query(VehicleMaintenance).order_by(VehicleMaintenance.service_date.desc()).all()
        rows = []
        for r in records:
            v = db.query(Vehicle).filter(Vehicle.vehicle_id == r.vehicle_id).first()
            plate = v.license_plate if v else r.vehicle_id
            rows.append([
                r.service_date.strftime("%Y-%m-%d"),
                plate,
                r.maintenance_type,
                f"${r.cost:.2f}",
                r.status,
                r.next_service_date.strftime("%Y-%m-%d"),
                r.performed_by or "Internal"
            ])
        total_cost = sum(r.cost for r in records)
        summary = {
            "Total Services Logged": len(records),
            "Total Maintenance Spend": f"${round(total_cost, 2)}",
        }
        return headers, rows, summary

    elif report_type == "driver_performance":
        headers = ["Driver Name", "License #", "Experience (Yrs)", "Status", "Trips Completed", "Distance (km)"]
        drivers = db.query(Driver).all()
        completed_trips = db.query(Trip).filter(Trip.status == "Completed").all()
        rows = []
        for d in drivers:
            u = db.query(User).filter(User.user_id == d.user_id).first()
            d_trips = [t for t in completed_trips if t.driver_id == d.driver_id]
            d_dist = sum(t.distance_km or 0.0 for t in d_trips)
            rows.append([
                u.full_name if u else "Driver",
                d.license_number,
                d.experience_years,
                d.status,
                len(d_trips),
                round(d_dist, 1)
            ])
        summary = {
            "Total Drivers": len(drivers),
            "Total Trips Completed": len(completed_trips)
        }
        return headers, rows, summary

    else:
        raise ValueError(f"Unknown report type: {report_type}")


def export_report_to_csv(headers: List[str], rows: List[List[Any]], summary: Dict[str, Any]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write summary block
    writer.writerow(["# FLEETFLOW OPERATIONAL REPORT"])
    writer.writerow(["# Generated At", datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")])
    for k, v in summary.items():
        writer.writerow([f"# {k}", v])
    writer.writerow([])  # blank line
    
    # Write table
    writer.writerow(headers)
    for r in rows:
        writer.writerow(r)
        
    return output.getvalue()


def export_report_to_html_pdf_source(
    report_title: str,
    headers: List[str],
    rows: List[List[Any]],
    summary: Dict[str, Any]
) -> str:
    """
    Renders a styled, print-ready HTML document suitable for browser printing or PDF converters.
    """
    summary_html = "".join(f"<div class='kpi-box'><span class='kpi-label'>{k}</span><span class='kpi-val'>{v}</span></div>" for k, v in summary.items())
    header_th = "".join(f"<th>{h}</th>" for h in headers)
    body_tr = "".join("<tr>" + "".join(f"<td>{cell}</td>" for cell in row) + "</tr>" for row in rows)

    return f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{report_title} - FleetFlow</title>
    <style>
        body {{ font-family: 'Segoe UI', Arial, sans-serif; margin: 30px; color: #1e293b; background: #fff; }}
        .header {{ border-bottom: 2px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px; }}
        .title {{ font-size: 24px; font-weight: bold; color: #312e81; margin: 0; }}
        .sub {{ font-size: 13px; color: #64748b; margin-top: 4px; }}
        .kpis {{ display: flex; gap: 15px; margin-bottom: 25px; }}
        .kpi-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 18px; flex: 1; }}
        .kpi-label {{ display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }}
        .kpi-val {{ font-size: 20px; font-weight: bold; color: #4f46e5; margin-top: 4px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }}
        th {{ background: #f1f5f9; color: #334155; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; font-weight: 600; }}
        td {{ padding: 9px 10px; border-bottom: 1px solid #e2e8f0; }}
        tr:nth-child(even) {{ background: #f8fafc; }}
        .footer {{ margin-top: 30px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }}
    </style>
</head>
<body>
    <div class="header">
        <div class="title">{report_title}</div>
        <div class="sub">Generated by FleetFlow Fleet Management System on {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')}</div>
    </div>
    <div class="kpis">
        {summary_html}
    </div>
    <table>
        <thead><tr>{header_th}</tr></thead>
        <tbody>{body_tr}</tbody>
    </table>
    <div class="footer">FleetFlow Enterprise Fleet Operations & Logistics Management Platform</div>
</body>
</html>"""
