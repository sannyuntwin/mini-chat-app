import json
from datetime import datetime, timezone
from typing import Optional, Tuple, Union

from fastapi import Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from starlette.concurrency import run_in_threadpool

from app.database import DEFAULT_ROOM_SLUG, SessionLocal, init_db
from app.deps import Identity, current_identity, get_db, resolve_identity
from app.models import Message, Room
from app.realtime import hub
from app.routes_auth import router as auth_router
from app.routes_rooms import router as rooms_router
from app.security import RateLimiter, guest_names

MAX_CONTENT = 500

# WebSocket close codes (4000+ are free for applications)
CLOSE_UNAUTHORIZED = 4401
CLOSE_NO_SUCH_ROOM = 4404

app = FastAPI(title="MyanChat (Handsome) Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

init_db()

app.include_router(auth_router)
app.include_router(rooms_router)

def iso(dt: datetime) -> str:
    # timestamps are stored as naive UTC
    return dt.replace(tzinfo=timezone.utc).isoformat().replace("+00:00", "Z")

def serialize(msg: Message) -> dict:
    # guests have no account row: their messages keep the name they used and user_id NULL
    if msg.user:
        username, guest = msg.user.username, False
    else:
        username, guest = msg.guest_name or "unknown", True
    return {"id": msg.id, "username": username, "guest": guest, "content": msg.content, "ts": iso(msg.timestamp)}

def parse_event(raw: str) -> Optional[dict]:
    try:
        event = json.loads(raw)
    except ValueError:
        return None
    return event if isinstance(event, dict) and isinstance(event.get("type"), str) else None

def resolve_ws_context(token: str, slug: str) -> Union[str, Tuple[Identity, int]]:
    """Who is connecting and to which room: (identity, room_id), or "auth" / "room"."""
    with SessionLocal() as db:
        identity = resolve_identity(db, token)
        if not identity:
            return "auth"
        room = db.query(Room).filter(Room.slug == slug).first()
        if not room:
            return "room"
        return identity, room.id

def save_message(identity: Identity, room_id: int, content: str) -> dict:
    with SessionLocal() as db:
        msg = Message(
            user_id=identity.user_id,
            guest_name=identity.username if identity.is_guest else None,
            room_id=room_id,
            content=content,
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)
        return {
            "id": msg.id,
            "username": identity.username,
            "guest": identity.is_guest,
            "content": content,
            "ts": iso(msg.timestamp),
        }

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/messages")
def messages(
    room: str = Query(DEFAULT_ROOM_SLUG),
    limit: int = Query(50, ge=1, le=200),
    after_id: Optional[int] = Query(None, ge=0),
    db: Session = Depends(get_db),
    identity: Identity = Depends(current_identity),
):
    """Latest `limit` messages of a room (oldest first), or everything newer than `after_id`."""
    room_row = db.query(Room).filter(Room.slug == room.lower()).first()
    if not room_row:
        raise HTTPException(status_code=404, detail="Room not found")

    q = db.query(Message).options(joinedload(Message.user)).filter(Message.room_id == room_row.id)
    if after_id is not None:
        rows = q.filter(Message.id > after_id).order_by(Message.id.asc()).limit(limit).all()
    else:
        rows = q.order_by(Message.id.desc()).limit(limit).all()
        rows.reverse()
    return [serialize(m) for m in rows]

@app.websocket("/ws")
async def websocket_endpoint(
    ws: WebSocket,
    token: str = Query(""),
    room: str = Query(DEFAULT_ROOM_SLUG),
):
    # Accept first: a refused handshake shows up in browsers as an anonymous 1006, while a
    # close code after accepting lets the client tell "sign in again" from "no such room".
    await ws.accept()
    slug = room.lower()
    ctx = await run_in_threadpool(resolve_ws_context, token, slug)
    if ctx == "auth":
        await ws.close(code=CLOSE_UNAUTHORIZED)
        return
    if ctx == "room":
        await ws.close(code=CLOSE_NO_SUCH_ROOM)
        return
    identity, room_id = ctx
    username = identity.username

    limiter = RateLimiter(limit=15, window_seconds=5)  # events per connection
    first_connection = hub.join(slug, ws, username, identity.is_guest)
    try:
        if first_connection:
            await hub.broadcast(slug, {"type": "system", "text": f"{username} joined"}, exclude=ws)
        await hub.broadcast_presence(slug)

        while True:
            event = parse_event(await ws.receive_text())
            if event is None:
                continue
            kind = event["type"]

            # keep a guest's name reserved while they're active; lose it if someone else took it
            if identity.is_guest and not guest_names.claim(username, identity.guest_id):
                await ws.close(code=CLOSE_UNAUTHORIZED)
                return

            if not limiter.allow("events"):
                if kind == "message":
                    await ws.send_text(json.dumps({"type": "error", "text": "You're sending messages too fast"}))
                continue

            if kind == "typing":
                await hub.broadcast(slug, {"type": "typing", "username": username}, exclude=ws)

            elif kind == "message":
                content = str(event.get("content") or "").strip()[:MAX_CONTENT]
                if not content:
                    continue
                saved = await run_in_threadpool(save_message, identity, room_id, content)
                await hub.broadcast(slug, {"type": "message", **saved})

    except WebSocketDisconnect:
        pass
    finally:
        name, was_last = hub.leave(slug, ws)
        if was_last:
            await hub.broadcast(slug, {"type": "system", "text": f"{name} left"})
            await hub.broadcast_presence(slug)
