import json
import logging
import asyncio
from typing import Dict, Set
import os

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

class PubSubManager:
    def __init__(self):
        self.subscribers: Dict[str, Set[asyncio.Queue]] = {}
        self.redis_client = None
        self._connected = False

    async def connect(self):
        try:
            import redis.asyncio as aioredis
            self.redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)
            await self.redis_client.ping()
            self._connected = True
            logger.info("Connected to Redis Pub/Sub layer.")
        except Exception as e:
            self._connected = False
            logger.info(f"Redis not available ({e}). Using in-memory Pub/Sub manager fallback.")

    async def subscribe(self, channel: str) -> asyncio.Queue:
        if channel not in self.subscribers:
            self.subscribers[channel] = set()
        queue = asyncio.Queue()
        self.subscribers[channel].add(queue)

        if self._connected and self.redis_client:
            try:
                pubsub = self.redis_client.pubsub()
                await pubsub.subscribe(channel)
            except Exception as e:
                logger.warning(f"Redis subscribe failed ({e}), falling back to in-memory subscription.")
        
        return queue

    async def unsubscribe(self, channel: str, queue: asyncio.Queue):
        if channel in self.subscribers and queue in self.subscribers[channel]:
            self.subscribers[channel].remove(queue)
            if not self.subscribers[channel]:
                del self.subscribers[channel]

    async def publish(self, channel: str, message: dict):
        payload = json.dumps(message)
        
        # In-memory distribution
        if channel in self.subscribers:
            for queue in self.subscribers[channel]:
                await queue.put(message)

        # Global Redis distribution
        if self._connected and self.redis_client:
            try:
                await self.redis_client.publish(channel, payload)
            except Exception as e:
                logger.warning(f"Redis publish failed: {e}")

pubsub_manager = PubSubManager()
