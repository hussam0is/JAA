"""
Multiplexed WebSocket connection manager.

One connection per browser tab (client_id).
Clients subscribe/unsubscribe to specific job_id streams.
The job_runner calls manager.broadcast(job_id, envelope) to fan out.
"""
import asyncio
import json
import logging
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self) -> None:
        # client_id → WebSocket
        self._connections: dict[str, WebSocket] = {}
        # job_id → set of subscribed client_ids
        self._subscriptions: dict[str, set[str]] = {}
        # client_id → set of subscribed job_ids (for cleanup)
        self._reverse_subs: dict[str, set[str]] = {}

    async def connect(self, client_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[client_id] = websocket
        self._reverse_subs[client_id] = set()
        logger.debug("WS client %s connected", client_id)

    def disconnect(self, client_id: str) -> None:
        self._connections.pop(client_id, None)
        job_ids = self._reverse_subs.pop(client_id, set())
        for job_id in job_ids:
            subs = self._subscriptions.get(job_id)
            if subs:
                subs.discard(client_id)
                if not subs:
                    self._subscriptions.pop(job_id, None)
        logger.debug("WS client %s disconnected", client_id)

    def subscribe(self, client_id: str, job_id: str) -> None:
        if job_id not in self._subscriptions:
            self._subscriptions[job_id] = set()
        self._subscriptions[job_id].add(client_id)
        if client_id in self._reverse_subs:
            self._reverse_subs[client_id].add(job_id)

    def unsubscribe(self, client_id: str, job_id: str) -> None:
        subs = self._subscriptions.get(job_id)
        if subs:
            subs.discard(client_id)
        rsubs = self._reverse_subs.get(client_id)
        if rsubs:
            rsubs.discard(job_id)

    async def broadcast(self, job_id: str, envelope: dict[str, Any]) -> None:
        """Send envelope to all clients subscribed to job_id."""
        subscribers = list(self._subscriptions.get(job_id, set()))
        if not subscribers:
            return

        message = json.dumps(envelope)
        dead: list[str] = []

        for client_id in subscribers:
            ws = self._connections.get(client_id)
            if ws is None:
                dead.append(client_id)
                continue
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(client_id)

        for client_id in dead:
            self.disconnect(client_id)

    async def send_to(self, client_id: str, envelope: dict[str, Any]) -> None:
        ws = self._connections.get(client_id)
        if ws:
            try:
                await ws.send_text(json.dumps(envelope))
            except Exception:
                self.disconnect(client_id)


manager = ConnectionManager()
