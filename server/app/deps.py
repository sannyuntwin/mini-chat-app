import unicodedata
from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User
from app.security import decode_claims, guest_names

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@dataclass(frozen=True)
class Identity:
    """Who is making a request: a registered user, or a guest (a name with no account)."""
    username: str
    is_guest: bool
    user_id: Optional[int] = None    # registered users
    guest_id: Optional[str] = None   # guests

def bearer_token(authorization: Optional[str]) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    return token if scheme.lower() == "bearer" else ""

def find_by_name(db: Session, username: str) -> Optional[User]:
    return db.query(User).filter(func.lower(User.username) == username.lower()).first()

def guest_id_of(token: str) -> Optional[str]:
    """The guest id inside a (valid) guest token, else None."""
    claims = decode_claims(token) or {}
    sub = str(claims.get("sub", ""))
    return sub[2:] if claims.get("guest") and sub.startswith("g:") else None

def resolve_identity(db: Session, token: str) -> Optional[Identity]:
    """Turn a login token into an Identity, or None if it isn't (or is no longer) valid."""
    claims = decode_claims(token)
    if not claims:
        return None

    if claims.get("guest"):
        name, guest_id = claims.get("name"), guest_id_of(token)
        if not name or not guest_id:
            return None
        # The name may have been registered by someone since this guest picked it
        if find_by_name(db, name):
            return None
        if not guest_names.claim(name, guest_id):
            return None
        return Identity(username=name, is_guest=True, guest_id=guest_id)

    try:
        user = db.get(User, int(claims.get("sub", "")))
    except ValueError:
        return None
    return Identity(username=user.username, is_guest=False, user_id=user.id) if user else None

def current_identity(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> Identity:
    identity = resolve_identity(db, bearer_token(authorization))
    if not identity:
        raise HTTPException(status_code=401, detail="Please sign in again")
    return identity

def current_user(identity: Identity = Depends(current_identity), db: Session = Depends(get_db)) -> User:
    """Registered users only - guests get a clear 403."""
    if identity.is_guest:
        raise HTTPException(status_code=403, detail="Create an account to do that")
    return db.get(User, identity.user_id)

def validate_display_text(value: str, label: str, min_len: int, max_len: int) -> str:
    """Names for users and rooms. Any language is fine (Myanmar included); control characters,
    odd whitespace and leading/trailing/double spaces are not."""
    value = (value or "").strip()
    if not (min_len <= len(value) <= max_len):
        raise HTTPException(status_code=422, detail=f"{label} must be {min_len}-{max_len} characters")
    for ch in value:
        cat = unicodedata.category(ch)
        if cat[0] == "C" or (cat[0] == "Z" and ch != " "):
            raise HTTPException(status_code=422, detail=f"{label} contains characters that aren't allowed")
    if "  " in value:
        raise HTTPException(status_code=422, detail=f"{label} can't contain repeated spaces")
    return value
