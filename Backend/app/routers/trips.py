from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_current_user
from app.models.user import User, RoleEnum
from app.schemas.trip import (
    TripCreate, TripResponse, RouteOptionsRequest
)
from app.crud.trip import (
    create_trip, get_trips, get_trip_by_id,
    start_trip, end_trip, recalculate_trip_route, delete_trip
)
from app.services.routing_service import calculate_route_options, recompute_eta

router = APIRouter(prefix="/trips", tags=["trips"])

@router.post("", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
def schedule_new_trip(
    trip_in: TripCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Drivers cannot schedule trips.")
    return create_trip(db, trip_in)

@router.get("", response_model=List[TripResponse])
def list_all_trips(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trips = get_trips(db, skip=skip, limit=limit)
    return trips

@router.get("/route-options")
def get_route_options(
    start_lat: float = Query(...),
    start_lng: float = Query(...),
    dest_lat: float = Query(...),
    dest_lng: float = Query(...)
):
    """Returns 4 route options: Fastest, Shortest, Traffic Avoidance, Fuel-Efficient."""
    return calculate_route_options(start_lat, start_lng, dest_lat, dest_lng)

@router.get("/{trip_id}", response_model=TripResponse)
def get_trip_details(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trip = get_trip_by_id(db, trip_id)
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    response_dict = TripResponse.model_validate(trip).model_dump()
    
    # Calculate live ETA if trip is in transit
    if trip.status == "In Transit" and trip.start_lat and trip.start_lng and trip.destination_lat and trip.destination_lng:
        rem_dist, rem_mins, eta_iso = recompute_eta(
            trip.start_lat, trip.start_lng,
            trip.destination_lat, trip.destination_lng
        )
        response_dict["remaining_distance_km"] = rem_dist
        response_dict["remaining_duration_mins"] = rem_mins
        response_dict["eta"] = eta_iso

    return response_dict

@router.post("/{trip_id}/start", response_model=TripResponse)
def start_trip_endpoint(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trip = start_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return trip

@router.post("/{trip_id}/end", response_model=TripResponse)
def end_trip_endpoint(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trip = end_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return trip

@router.post("/{trip_id}/recalculate-route", response_model=TripResponse)
def recalculate_route_endpoint(
    trip_id: str,
    route_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trip = recalculate_trip_route(db, trip_id, new_route_type=route_type)
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return trip

@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip_endpoint(
    trip_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.Driver:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Drivers cannot delete trips.")
    success = delete_trip(db, trip_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return None
