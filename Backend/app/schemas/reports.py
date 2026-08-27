from typing import Optional, List, Dict, Any
from datetime import date
from pydantic import BaseModel


class ReportExportRequest(BaseModel):
    report_type: str  # utilization, fuel, driver_performance, delivery, maintenance
    format: str = "pdf"  # pdf or excel (csv)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    vehicle_id: Optional[str] = None
    driver_id: Optional[str] = None


class ReportPreviewResponse(BaseModel):
    report_type: str
    generated_at: str
    date_range: str
    total_records: int
    headers: List[str]
    rows: List[List[Any]]
    summary_metrics: Dict[str, Any]
