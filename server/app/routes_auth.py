import secrets
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.deps import (
    Identity,
    bearer_token,
    current_identity,
    current_user,
    find_by_name,
    get_db,
    guest_id_of,
    validate_display_text,
)
from app.models import User
from app.security import (
    DUMMY_HASH,
    create_guest_token,
    create_token,
    guest_creations,
    guest_names,
    hash_password,
    login_failures,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

RESERVED_NAMES = {"system", "admin", "anonymous"}
BAD_LOGIN = "Invalid username or password"

class Credentials(BaseModel):
    username: str = ""
    password: str = ""

class GuestRequest(BaseModel):
    username: str = ""

class PasswordChange(BaseModel):
    current_password: str = ""
    new_password: str = ""

def iso(dt) -> Optional[str]:
    return dt.replace(tzinfo=timezone.utc).isoformat().replace("+00:00", "Z") if dt else None

def user_out(user: User) -> dict:
    return {"id": user.id, "username": user.username, "guest": False, "created_at": iso(user.created_at)}

def session_out(user: User) -> dict:
    return {"token": create_token(user.id, user.username), "user": user_out(user)}

def check_password_rules(password: str):
    if not (8 <= len(password) <= 128):
        raise HTTPException(status_code=422, detail="Password must be 8-128 characters")

def check_name_allowed(username: str):
    if username.lower() in RESERVED_NAMES:
        raise HTTPException(status_code=422, detail="That username is reserved")

@router.post("/register", status_code=201)
def register(
    body: Credentials,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    username = validate_display_text(body.username, "Username", 2, 20)
    check_password_rules(body.password)
    check_name_allowed(username)

    existing = find_by_name(db, username)
    if existing and existing.password_hash:
        raise HTTPException(status_code=409, detail="That username is already taken")

    # A guest may turn the name they're using into an account; nobody else may take it meanwhile
    my_guest_id = guest_id_of(bearer_token(authorization))
    if guest_names.held_by_other(username, my_guest_id):
        raise HTTPException(status_code=409, detail="A guest is using that name right now. Please pick another.")

    hashed = hash_password(body.password)
    if existing:
        # a name that was used before accounts existed: the first person to register it claims it
        existing.password_hash = hashed
        existing.created_at = existing.created_at or datetime.utcnow()
        user = existing
    else:
        user = User(username=username, nickname=username, password_hash=hashed, created_at=datetime.utcnow())
        db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="That username is already taken")
    db.refresh(user)
    guest_names.release(user.username)
    return session_out(user)

@router.post("/login")
def login(body: Credentials, request: Request, db: Session = Depends(get_db)):
    key = f"{request.client.host if request.client else '?'}|{body.username.strip().lower()}"
    if login_failures.blocked(key):
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in a few minutes.")

    user = find_by_name(db, body.username.strip())
    # always run one scrypt so an unknown name costs the same as a wrong password
    ok = verify_password(body.password, user.password_hash if user and user.password_hash else DUMMY_HASH)
    if not (user and user.password_hash and ok):
        login_failures.record(key)
        raise HTTPException(status_code=401, detail=BAD_LOGIN)

    login_failures.reset(key)
    return session_out(user)

@router.post("/guest", status_code=201)
def guest(body: GuestRequest, request: Request, db: Session = Depends(get_db)):
    """A name with no account. Optional: leave it empty to get 'Guest-1234'."""
    ip = request.client.host if request.client else "?"
    # Only successful sessions count, so typos and taken names don't use up the allowance
    if guest_creations.blocked(ip):
        raise HTTPException(status_code=429, detail="Too many guest sessions from your network. Try again later.")

    guest_id = secrets.token_hex(8)
    requested = body.username.strip()

    if requested:
        name = validate_display_text(requested, "Name", 2, 20)
        check_name_allowed(name)
        if find_by_name(db, name):
            raise HTTPException(status_code=409, detail="That name belongs to a registered user. Pick another, or sign in.")
        if not guest_names.claim(name, guest_id):
            raise HTTPException(status_code=409, detail="Someone is using that name right now. Pick another.")
    else:
        for _ in range(50):
            name = f"Guest-{secrets.randbelow(9000) + 1000}"
            if not find_by_name(db, name) and guest_names.claim(name, guest_id):
                break
        else:
            raise HTTPException(status_code=503, detail="Couldn't find a free guest name. Try again.")

    guest_creations.record(ip)
    return {
        "token": create_guest_token(guest_id, name),
        "user": {"id": None, "username": name, "guest": True, "created_at": None},
    }

@router.get("/me")
def me(identity: Identity = Depends(current_identity), db: Session = Depends(get_db)):
    if identity.is_guest:
        return {"id": None, "username": identity.username, "guest": True, "created_at": None}
    return user_out(db.get(User, identity.user_id))

@router.post("/password")
def change_password(body: PasswordChange, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status_code=403, detail="Current password is incorrect")
    check_password_rules(body.new_password)
    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"ok": True}
