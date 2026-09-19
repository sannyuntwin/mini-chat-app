import json
from typing import Dict, List, Optional, Tuple

from fastapi import WebSocket

class RoomHub:
    """Tracks who is connected to which room and fans events out to a room.

    A user can have several connections (tabs) in the same room; they count once
    for presence, and join/leave notices fire only for their first/last connection."""

    def __init__(self):
        # room slug -> {socket: (username, is_guest)}
        self.rooms: Dict[str, Dict[WebSocket, Tuple[str, bool]]] = {}

    @staticmethod
    def _names(conns) -> set:
        return {name for name, _ in conns.values()}

    def join(self, slug: str, ws: WebSocket, username: str, is_guest: bool) -> bool:
        """Register a connection. True if it is the user's first one in the room."""
        conns = self.rooms.setdefault(slug, {})
        first = username not in self._names(conns)
        conns[ws] = (username, is_guest)
        return first

    def leave(self, slug: str, ws: WebSocket) -> Tuple[Optional[str], bool]:
        """Unregister a connection. Returns (username, was_their_last_connection)."""
        conns = self.rooms.get(slug, {})
        entry = conns.pop(ws, None)
        name = entry[0] if entry else None
        last = name is not None and name not in self._names(conns)
        if not conns:
            self.rooms.pop(slug, None)
        return name, last

    def users(self, slug: str) -> List[dict]:
        """Distinct people in the room: [{"name": ..., "guest": bool}], sorted by name."""
        people = set(self.rooms.get(slug, {}).values())
        return [{"name": n, "guest": g} for n, g in sorted(people, key=lambda p: p[0].lower())]

    def online_counts(self) -> Dict[str, int]:
        return {slug: len(self._names(conns)) for slug, conns in self.rooms.items()}

    async def broadcast(self, slug: str, payload: dict, exclude: Optional[WebSocket] = None):
        text = json.dumps(payload)
        for conn in list(self.rooms.get(slug, {})):
            if conn is exclude:
                continue
            try:
                await conn.send_text(text)
            except Exception:
                # a dead socket is cleaned up by its own handler when the disconnect arrives
                pass

    async def broadcast_presence(self, slug: str):
        await self.broadcast(slug, {"type": "presence", "users": self.users(slug)})

hub = RoomHub()
