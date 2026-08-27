from typing import Optional
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.schemas.reports import ReportPreviewResponse
from app.services.report_generator import (
    generate_report_data, export_report_to_csv, export_report_to_html_pdf_source
)

router = APIRouter(prefix="/reports", tags=["reports"])


def validate_report_access(report_type: str, current_user: User):
    if current_user.role in [RoleEnum.Admin, RoleEnum.FleetManager]:
        return
    if current_user.role == RoleEnum.Dispatcher:
        if report_type != "delivery":
            raise HTTPException(status_code=403, detail="Dispatchers can only generate Delivery Performance Reports.")
        return
    if current_user.role == RoleEnum.Driver:
        if report_type != "driver_performance":
            raise HTTPException(status_code=403, detail="Drivers can only view Driver Performance summaries.")
        return
    raise HTTPException(status_code=403, detail="Access denied.")


@router.get("/preview", response_model=ReportPreviewResponse)
def preview_report(
    report_type: str = Query(..., description="utilization, fuel, delivery, maintenance, driver_performance"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    validate_report_access(report_type, current_user)
    headers, rows, summary = generate_report_data(db, report_type, start_date, end_date)

    date_str = f"{start_date or 'All time'} to {end_date or 'Present'}"
    return ReportPreviewResponse(
        report_type=report_type,
        generated_at=datetime.utcnow().isoformat(),
        date_range=date_str,
        total_records=len(rows),
        headers=headers,
        rows=rows,
        summary_metrics=summary
    )


@router.get("/export/csv")
def export_csv(
    report_type: str = Query(...),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    validate_report_access(report_type, current_user)
    headers, rows, summary = generate_report_data(db, report_type, start_date, end_date)
    csv_content = export_report_to_csv(headers, rows, summary)
    
    filename = f"fleetflow_{report_type}_report_{datetime.utcnow().strftime('%Y%m%d')}.csv"
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/export/pdf")
def export_pdf_html(
    report_type: str = Query(...),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    validate_report_access(report_type, current_user)
    headers, rows, summary = generate_report_data(db, report_type, start_date, end_date)
    title = f"{report_type.replace('_', ' ').title()} Report"
    html_content = export_report_to_html_pdf_source(title, headers, rows, summary)

    filename = f"fleetflow_{report_type}_report_{datetime.utcnow().strftime('%Y%m%d')}.html"
    return Response(
        content=html_content,
        media_type="text/html",
        headers={"Content-Disposition": f"inline; filename={filename}"}
    )
