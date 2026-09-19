import re
import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import Identity, current_identity, current_user, get_db, validate_display_text
from app.models import Room, User
from app.realtime import hub

router = APIRouter(prefix="/rooms", tags=["rooms"])

MAX_ROOMS_PER_USER = 10

class NewRoom(BaseModel):
    name: str = ""

def slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:30]
    # names in other scripts (e.g. Myanmar) have no ASCII letters to build a slug from
    return slug or "room-" + secrets.token_hex(3)

def unique_slug(db: Session, name: str) -> str:
    base = slugify(name)
    slug, n = base, 2
    while db.query(Room.id).filter(Room.slug == slug).first():
        slug = f"{base}-{n}"
        n += 1
    return slug

def room_out(room: Room, online: int = 0) -> dict:
    return {"id": room.id, "slug": room.slug, "name": room.name, "online": online}

@router.get("")
def list_rooms(db: Session = Depends(get_db), identity: Identity = Depends(current_identity)):
    counts = hub.online_counts()
    return [room_out(r, counts.get(r.slug, 0)) for r in db.query(Room).order_by(Room.id).all()]

@router.post("", status_code=201)
def create_room(body: NewRoom, db: Session = Depends(get_db), user: User = Depends(current_user)):
    name = validate_display_text(body.name, "Room name", 2, 30)
    if db.query(Room.id).filter(func.lower(Room.name) == name.lower()).first():
        raise HTTPException(status_code=409, detail="A room with that name already exists")
    if db.query(Room.id).filter(Room.created_by == user.id).count() >= MAX_ROOMS_PER_USER:
        raise HTTPException(status_code=403, detail=f"You can create up to {MAX_ROOMS_PER_USER} rooms")

    room = Room(slug=unique_slug(db, name), name=name, created_by=user.id)
    db.add(room)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A room with that name already exists")
    db.refresh(room)
    return room_out(room)
