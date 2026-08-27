from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.schemas.analytics import (
    FleetUtilizationResponse, DriverPerformanceResponse,
    DeliveryPerformanceResponse, MaintenanceAnalyticsResponse,
    SystemOverviewAnalytics
)
from app.crud.analytics import (
    compute_fleet_utilization, compute_driver_performance,
    compute_delivery_performance, compute_maintenance_analytics,
    compute_system_overview
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/fleet", response_model=FleetUtilizationResponse)
def get_fleet_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can view Fleet Analytics.")
    return compute_fleet_utilization(db)


@router.get("/drivers", response_model=DriverPerformanceResponse)
def get_driver_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can view Driver Analytics.")
    return compute_driver_performance(db)


@router.get("/logistics", response_model=DeliveryPerformanceResponse)
def get_logistics_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager, RoleEnum.Dispatcher]:
        raise HTTPException(status_code=403, detail="Access denied.")
    return compute_delivery_performance(db)


@router.get("/maintenance", response_model=MaintenanceAnalyticsResponse)
def get_maintenance_analytics_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [RoleEnum.Admin, RoleEnum.FleetManager]:
        raise HTTPException(status_code=403, detail="Only Admin or Fleet Manager can view Maintenance Analytics.")
    return compute_maintenance_analytics(db)


@router.get("/overview", response_model=SystemOverviewAnalytics)
def get_system_overview_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != RoleEnum.Admin:
        raise HTTPException(status_code=403, detail="Only Admin can view full System Overview Analytics.")
    return compute_system_overview(db)
