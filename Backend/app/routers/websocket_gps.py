import json
import logging
import asyncio
from typing import Dict, Set
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.schemas.gps import GPSPing
from app.crud.gps import record_gps_ping
from app.core.redis_pubsub import pubsub_manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websockets"])

# Connection Manager for WebSocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, vehicle_id: str, websocket: WebSocket):
        await websocket.accept()
        if vehicle_id not in self.active_connections:
            self.active_connections[vehicle_id] = set()
        self.active_connections[vehicle_id].add(websocket)
        logger.info(f"WebSocket client connected to vehicle telemetry: {vehicle_id}")

    def disconnect(self, vehicle_id: str, websocket: WebSocket):
        if vehicle_id in self.active_connections and websocket in self.active_connections[vehicle_id]:
            self.active_connections[vehicle_id].remove(websocket)
            if not self.active_connections[vehicle_id]:
                del self.active_connections[vehicle_id]
        logger.info(f"WebSocket client disconnected from vehicle telemetry: {vehicle_id}")

    async def broadcast_to_vehicle(self, vehicle_id: str, message: dict):
        if vehicle_id in self.active_connections:
            disconnected = set()
            for ws in list(self.active_connections[vehicle_id]):
                try:
                    await ws.send_json(message)
                except Exception as e:
                    logger.warning(f"Error sending message to socket: {e}")
                    disconnected.add(ws)
            for ws in disconnected:
                self.disconnect(vehicle_id, ws)

manager = ConnectionManager()

@router.on_event("startup")
async def startup_event():
    await pubsub_manager.connect()

@router.websocket("/ws/gps/{vehicle_id}")
async def websocket_gps_endpoint(websocket: WebSocket, vehicle_id: str):
    await manager.connect(vehicle_id, websocket)
    db = SessionLocal()
    
    try:
        while True:
            data_text = await websocket.receive_text()
            try:
                data = json.loads(data_text)
                ping = GPSPing(
                    vehicle_id=vehicle_id,
                    latitude=data.get("latitude", 0.0),
                    longitude=data.get("longitude", 0.0),
                    speed=data.get("speed", 0.0)
                )

                # Record ping in DB and check geofence
                db_ping, geofence_event = record_gps_ping(db, ping)

                broadcast_msg = {
                    "type": "LOCATION_UPDATE",
                    "vehicle_id": vehicle_id,
                    "latitude": ping.latitude,
                    "longitude": ping.longitude,
                    "speed": ping.speed,
                    "recorded_time": db_ping.recorded_time.isoformat()
                }

                if geofence_event:
                    broadcast_msg["geofence_event"] = geofence_event

                # Broadcast to local subscribers & Redis Pub/Sub
                await manager.broadcast_to_vehicle(vehicle_id, broadcast_msg)
                await manager.broadcast_to_vehicle("all", broadcast_msg)
                await pubsub_manager.publish(f"gps:{vehicle_id}", broadcast_msg)

            except json.JSONDecodeError:
                await websocket.send_json({"error": "Invalid JSON format"})
            except Exception as ex:
                logger.error(f"Error processing GPS ping: {ex}")
                await websocket.send_json({"error": str(ex)})

    except WebSocketDisconnect:
        manager.disconnect(vehicle_id, websocket)
    finally:
        db.close()
