import base64
import hashlib
import hmac
import os
import secrets
import time
from collections import defaultdict, deque
from typing import Optional

import jwt

TOKEN_TTL_SECONDS = 30 * 24 * 3600
GUEST_TOKEN_TTL_SECONDS = 7 * 24 * 3600
GUEST_NAME_HOLD_SECONDS = 6 * 3600

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    # Fine for local dev, but every restart signs everyone out. Set SECRET_KEY in production.
    SECRET_KEY = secrets.token_urlsafe(32)
    print("WARNING: SECRET_KEY is not set - using a random key; logins will not survive a restart.")

# --- passwords (scrypt, standard library only) ---

_N, _R, _P = 2 ** 14, 8, 1

def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode()

def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P, dklen=32)
    return f"scrypt${_N}${_R}${_P}${_b64(salt)}${_b64(digest)}"

def verify_password(password: str, stored: Optional[str]) -> bool:
    try:
        scheme, n, r, p, salt, digest = (stored or "").split("$")
        if scheme != "scrypt":
            return False
        candidate = hashlib.scrypt(
            password.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=32
        )
        return hmac.compare_digest(candidate, base64.b64decode(digest))
    except (ValueError, TypeError):
        return False

# Verified against when the account doesn't exist, so "no such user" and "wrong password" take the same time
DUMMY_HASH = hash_password(secrets.token_urlsafe(8))

# --- tokens ---

def create_token(user_id: int, username: str) -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": str(user_id), "name": username, "iat": now, "exp": now + TOKEN_TTL_SECONDS},
        SECRET_KEY,
        algorithm="HS256",
    )

def create_guest_token(guest_id: str, name: str) -> str:
    now = int(time.time())
    return jwt.encode(
        {"sub": f"g:{guest_id}", "name": name, "guest": True, "iat": now, "exp": now + GUEST_TOKEN_TTL_SECONDS},
        SECRET_KEY,
        algorithm="HS256",
    )

def decode_claims(token: str) -> Optional[dict]:
    """The verified token payload, or None if the token is missing, forged or expired."""
    if not token:
        return None
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None

# --- tiny in-memory rate limiter (per process) ---

class RateLimiter:
    def __init__(self, limit: int, window_seconds: float):
        self.limit = limit
        self.window = window_seconds
        self.hits = defaultdict(deque)

    def _prune(self, key, now):
        q = self.hits[key]
        while q and now - q[0] > self.window:
            q.popleft()
        if not q:
            self.hits.pop(key, None)
        return q

    def blocked(self, key) -> bool:
        return len(self._prune(key, time.monotonic())) >= self.limit

    def record(self, key):
        self.hits[key].append(time.monotonic())

    def reset(self, key):
        self.hits.pop(key, None)

    def allow(self, key) -> bool:
        """Count one event; False once the limit is exceeded."""
        now = time.monotonic()
        if len(self._prune(key, now)) >= self.limit:
            return False
        self.hits[key].append(now)
        return True

login_failures = RateLimiter(limit=5, window_seconds=15 * 60)
guest_creations = RateLimiter(limit=20, window_seconds=10 * 60)  # successful guest sessions per IP

# --- names held by guests ---

class GuestNames:
    """Guests have no account row, so the names they use are reserved here (in memory).

    A name stays reserved for a while after the guest's last activity, which stops another
    guest - or a new registration - from taking it over from under them."""

    def __init__(self, hold_seconds: float):
        self.hold = hold_seconds
        self.held = {}  # lower-cased name -> (guest_id, expires_at)

    def _prune(self):
        now = time.monotonic()
        for key in [k for k, (_, expires) in self.held.items() if expires <= now]:
            del self.held[key]

    def claim(self, name: str, guest_id: str) -> bool:
        """Reserve (or refresh) `name` for this guest. False if another guest holds it."""
        self._prune()
        holder = self.held.get(name.lower())
        if holder and holder[0] != guest_id:
            return False
        self.held[name.lower()] = (guest_id, time.monotonic() + self.hold)
        return True

    def held_by_other(self, name: str, guest_id: Optional[str] = None) -> bool:
        self._prune()
        holder = self.held.get(name.lower())
        return bool(holder and holder[0] != guest_id)

    def release(self, name: str):
        self.held.pop(name.lower(), None)

guest_names = GuestNames(GUEST_NAME_HOLD_SECONDS)
