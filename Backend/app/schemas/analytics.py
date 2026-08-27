from typing import List, Dict, Any, Optional
from pydantic import BaseModel


class StatusCount(BaseModel):
    status: str
    count: int
    percentage: float


class FleetUtilizationResponse(BaseModel):
    total_vehicles: int
    active_vehicles: int
    assigned_vehicles: int
    maintenance_vehicles: int
    available_vehicles: int
    fleet_utilization_rate_pct: float
    status_breakdown: List[StatusCount]


class DriverPerformanceResponse(BaseModel):
    total_drivers: int
    active_drivers_count: int
    completed_trips_count: int
    total_distance_driven_km: float
    on_time_delivery_rate_pct: float
    average_attendance_rate_pct: float
    top_drivers: List[Dict[str, Any]]


class DeliveryPerformanceResponse(BaseModel):
    total_shipments: int
    delivered_count: int
    in_transit_count: int
    delayed_count: int
    cancelled_count: int
    on_time_rate_pct: float
    delayed_rate_pct: float
    average_delivery_duration_hours: float
    route_type_breakdown: Dict[str, int]


class MaintenanceAnalyticsResponse(BaseModel):
    total_maintenance_records: int
    total_maintenance_cost: float
    upcoming_maintenance_count: int
    overdue_maintenance_count: int
    cost_by_type: Dict[str, float]
    cost_by_vehicle: List[Dict[str, Any]]


class SystemOverviewAnalytics(BaseModel):
    fleet_utilization: FleetUtilizationResponse
    driver_performance: DriverPerformanceResponse
    delivery_performance: DeliveryPerformanceResponse
    maintenance_summary: MaintenanceAnalyticsResponse
    fuel_summary: Dict[str, Any]
