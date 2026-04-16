"""WebSocket endpoint: ws://host/ws/{client_id}"""
import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.ws.manager import manager

logger = logging.getLogger(__name__)
ws_router = APIRouter()


@ws_router.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str) -> None:
    await manager.connect(client_id, websocket)
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await manager.send_to(client_id, {"type": "error", "payload": {"message": "Invalid JSON"}})
                continue

            msg_type = msg.get("type")
            job_id = msg.get("job_id")

            if msg_type == "subscribe" and job_id:
                manager.subscribe(client_id, job_id)
                logger.debug("Client %s subscribed to job %s", client_id, job_id)

            elif msg_type == "unsubscribe" and job_id:
                manager.unsubscribe(client_id, job_id)

            elif msg_type == "ping":
                await manager.send_to(client_id, {"type": "pong"})

            else:
                await manager.send_to(client_id, {"type": "error", "payload": {"message": f"Unknown message type: {msg_type}"}})

    except WebSocketDisconnect:
        manager.disconnect(client_id)
