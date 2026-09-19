# server/app/database.py
import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from app.models import Base, Room

from dotenv import load_dotenv
load_dotenv()

# Read DATABASE_URL from environment (Render sets this for managed DB)
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    # fallback for local Docker compose / local dev
    DATABASE_URL = "postgresql+psycopg2://chatuser:chatpass@db:5432/mini_chat"

# Render (and some providers) return "postgres://", SQLAlchemy expects "postgresql+psycopg2://"
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)

# SQL logging is off by default (statements can include password hashes); set SQL_ECHO=1 to debug
engine = create_engine(DATABASE_URL, echo=os.getenv("SQL_ECHO") == "1", future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

DEFAULT_ROOM_SLUG = "general"
DEFAULT_ROOM_NAME = "Everyone"

def migrate():
    """create_all() only creates missing tables, so add the columns introduced later.
    Idempotent: safe to run on every start, on both an old and a fresh database."""
    insp = inspect(engine)
    users = {c["name"] for c in insp.get_columns("users")}
    messages = {c["name"] for c in insp.get_columns("messages")}
    with engine.begin() as conn:
        if "password_hash" not in users:
            conn.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
        if "created_at" not in users:
            conn.execute(text("ALTER TABLE users ADD COLUMN created_at TIMESTAMP"))
        if "guest_name" not in messages:
            conn.execute(text("ALTER TABLE messages ADD COLUMN guest_name VARCHAR(50)"))
        if "room_id" not in messages:
            conn.execute(text("ALTER TABLE messages ADD COLUMN room_id INTEGER REFERENCES rooms(id)"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_messages_room_id_id ON messages (room_id, id)"))

def seed_default_room():
    """Make sure the default room exists and that pre-rooms messages live in it."""
    with SessionLocal() as db:
        room = db.query(Room).filter(Room.slug == DEFAULT_ROOM_SLUG).first()
        if not room:
            room = Room(slug=DEFAULT_ROOM_SLUG, name=DEFAULT_ROOM_NAME)
            db.add(room)
            db.commit()
            db.refresh(room)
        db.execute(text("UPDATE messages SET room_id = :rid WHERE room_id IS NULL"), {"rid": room.id})
        db.commit()

def init_db():
    Base.metadata.create_all(bind=engine)
    migrate()
    seed_default_room()
