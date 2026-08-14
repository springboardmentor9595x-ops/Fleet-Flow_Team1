import math
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.core.deps import get_current_user

router = APIRouter()

class RoutePlan(BaseModel):
    origin_lat: float
    origin_lon: float
    dest_lat: float
    dest_lon: float
    traffic: str = "medium"  # low / medium / high

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

# traffic slowdown multipliers (bigger = slower)
TRAFFIC_FACTOR = {
    "low":    {"direct": 1.0, "bypass": 1.05},
    "medium": {"direct": 1.4, "bypass": 1.1},
    "high":   {"direct": 1.9, "bypass": 1.2},
}

@router.post("/plan")
def plan_route(plan: RoutePlan, current_user = Depends(get_current_user)):
    base_km = haversine(plan.origin_lat, plan.origin_lon, plan.dest_lat, plan.dest_lon)
    f = TRAFFIC_FACTOR.get(plan.traffic, TRAFFIC_FACTOR["medium"])

    # at 60 km/h, minutes = km * slowdown factor
    direct_min = base_km * f["direct"]
    bypass_min = base_km * 1.25 * f["bypass"]

    routes = [
        {"name": "Direct Route", "distance_km": round(base_km, 1), "estimated_minutes": int(direct_min)},
        {"name": "Bypass Route", "distance_km": round(base_km * 1.25, 1), "estimated_minutes": int(bypass_min)},
    ]
    best = min(routes, key=lambda r: r["estimated_minutes"])
    return {
        "traffic": plan.traffic,
        "routes": routes,
        "recommended": best["name"],
        "estimated_minutes": best["estimated_minutes"],
    }