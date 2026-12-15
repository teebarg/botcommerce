import asyncio, time
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime, timezone, timedelta
from app.core.logging import logger
from typing import Dict, Optional, Set


class InMemoryWebSocketManager:
    """Tracks live sockets in this process.

    `connections` maps a key (a guest session id, later promoted to the user id) to the SET of
    sockets under it. A browser's session id lives in localStorage, so every tab of the same
    browser (and every reconnect) shares one key. With one socket per key, the newest tab
    replaced the older one: the older tab stayed "connected" on the client but received nothing,
    and when either tab closed it closed the other's socket too.
    """

    def __init__(self, idle_timeout_seconds: int = 60 * 5) -> None:
        self.connections: Dict[str, Set[WebSocket]] = {}
        self.heartbeats: Dict[str, Dict] = {}
        self.idle_timeout = timedelta(seconds=idle_timeout_seconds)
        self.cleanup_task = None
        self._sessions_task: Optional[asyncio.Task] = None

    async def start(self) -> None:
        """Start background tasks (like idle cleanup)."""
        if not self.cleanup_task:
            self.cleanup_task = asyncio.create_task(self._idle_cleanup_loop())

    async def register(self, user_id: str, websocket: WebSocket) -> None:
        """Register an already-accepted WebSocket under a new ID."""
        self.connections.setdefault(str(user_id), set()).add(websocket)

    async def connect(self, user_id: str, websocket: WebSocket, metadata: Optional[dict] = None) -> bool:
        try:
            await websocket.accept()
            self.connections.setdefault(str(user_id), set()).add(websocket)
            self.heartbeats[str(user_id)] = metadata
            logger.debug(f"✅ User {user_id} connected.")
            return True
        except Exception as e:
            logger.error(f"❌ Failed to establish WebSocket connection for {user_id}: {e}")
            return False

    def _drop(self, key: str, websocket: WebSocket) -> None:
        """Forget one socket; forget the key (and its heartbeat) once it has none left."""
        sockets = self.connections.get(key)
        if sockets is None:
            return
        sockets.discard(websocket)
        if not sockets:
            self.connections.pop(key, None)
            self.heartbeats.pop(key, None)

    async def disconnect(self, user_id: str, websocket: Optional[WebSocket] = None) -> None:
        """Close one socket (pass `websocket`) or every socket under the key (omit it)."""
        key = str(user_id)
        sockets = self.connections.get(key)
        if not sockets:
            return
        targets = [websocket] if websocket is not None else list(sockets)
        for ws in targets:
            if ws not in sockets:
                continue
            try:
                await ws.close()
            except Exception:
                pass
            self._drop(key, ws)
        logger.debug(f"👋 User {user_id} disconnected.")

    async def _send(self, key: str, ws: WebSocket, message: dict) -> bool:
        try:
            # A stalled client must not hold up everyone else's broadcast.
            await asyncio.wait_for(ws.send_json(message), timeout=5)
            return True
        except WebSocketDisconnect:
            await self.disconnect(key, ws)
            return False
        except Exception as e:
            logger.debug(f"❌ Failed to send message to {key}: {e}")
            await self.disconnect(key, ws)
            return False

    async def send_to_user(self, user_id: str, data: dict, message_type: str = "general") -> bool:
        user_id = str(user_id)
        sockets = list(self.connections.get(user_id, ()))
        if not sockets:
            logger.warning(f"⚠️ User {user_id} not connected.")
            return False

        message = {
            **data,
            "type": message_type,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        results = await asyncio.gather(*(self._send(user_id, ws, message) for ws in sockets))
        return any(results)

    async def broadcast_to_all(self, data: dict, message_type: str = "broadcast") -> int:
        message = {
            **data,
            "type": message_type,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        targets = [(key, ws) for key, sockets in self.connections.items() for ws in list(sockets)]
        results = await asyncio.gather(
            *(self._send(key, ws, message) for key, ws in targets),
            return_exceptions=True,
        )
        return sum(1 for r in results if r is True)

    def get_connected_users(self) -> list:
        return list(self.connections.keys())

    def get_connection_count(self) -> int:
        return sum(len(s) for s in self.connections.values())

    async def handle_heartbeat(self, user_id: str, metadata: Dict) -> None:
        """Update the last seen heartbeat timestamp."""
        if user_id in self.heartbeats:
            self.heartbeats[user_id] = metadata

    async def handle_heartbeat_field(self, user_id: str, field: str, value: str) -> None:
        """Update the heartbeat field."""
        if str(user_id) in self.heartbeats:
            try:
                self.heartbeats[str(user_id)][field] = value
            except Exception as e:
                logger.error(f"Failed to update heartbeat field {field} for user {user_id}: {e}")


    def schedule_sessions_broadcast(self, delay: float = 2.0) -> None:
        """Coalesce bursts of connect/disconnect events into one broadcast. Building the
        session list is O(connections), so doing it per event is O(n^2) under load."""
        if self._sessions_task and not self._sessions_task.done():
            return
        self._sessions_task = asyncio.create_task(self._delayed_sessions_broadcast(delay))

    async def _delayed_sessions_broadcast(self, delay: float) -> None:
        await asyncio.sleep(delay)
        try:
            await self.broadcast_sessions()
        except Exception as e:
            logger.error(f"Failed to broadcast sessions: {e}")

    async def broadcast_sessions(self):
        """Online-users list (emails, current pages) goes to admin connections only."""
        admin_ids = [
            uid for uid, data in self.heartbeats.items()
            if isinstance(data, dict) and data.get("is_admin") and uid in self.connections
        ]
        if not admin_ids:
            return

        sessions = []
        for key, data in self.heartbeats.items():
            if not isinstance(data, dict):
                continue
            sessions.append({
                "id": key,
                "type": data.get("type", "guest"),
                "email": data.get("email", "Unknown"),
                "location": data.get("location", "Unknown"),
                "path": data.get("path", "/"),
                "last_seen": int(time.time()) - int(data.get("updated_at", 0))
            })

        await asyncio.gather(
            *(self.send_to_user(uid, {"users": sessions}, "online-users") for uid in admin_ids),
            return_exceptions=True,
        )

    async def promote_connection(self, old_id: str, new_id: str, metadata: Dict, websocket: WebSocket) -> bool:
        """Move ONE socket from its guest key to the user's key. Other tabs that still sit
        under the guest key are left alone."""
        old_id, new_id = str(old_id), str(new_id)
        if websocket not in self.connections.get(old_id, ()):
            return False

        old_metadata = self.heartbeats.get(old_id, {})
        self.connections.setdefault(new_id, set()).add(websocket)
        self.heartbeats[new_id] = {**self.heartbeats.get(new_id, {}), **old_metadata, **metadata}
        self._drop(old_id, websocket)

        logger.debug(f"🔁 Promoted connection from {old_id} → {new_id}")
        return True

    async def _idle_cleanup_loop(self):
        while True:
            now = int(time.time())
            to_disconnect = [
                user_id for user_id, data in list(self.heartbeats.items())
                if isinstance(data, dict) and
                (now - int(data.get("updated_at", now))) > self.idle_timeout.seconds
            ]

            for user_id in to_disconnect:
                logger.debug(f"⏳ Disconnecting idle user {user_id}")
                await self.disconnect(user_id)

            await asyncio.sleep(60)


manager = InMemoryWebSocketManager()