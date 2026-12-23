from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import io
import re
import time
import hmac
import hashlib
import secrets
import asyncio
import csv
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
import socketio
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field

import google_form

# ============= Setup =============
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24 * 7  # 7 days

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============= Socket.IO =============
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

async def broadcast_update(event_type: str = "state"):
    """Broadcast to all connected clients that state has changed."""
    await sio.emit('update', {'type': event_type, 'ts': datetime.now(timezone.utc).isoformat()})

@sio.event
async def connect(sid, environ):
    logger.info(f"Socket connected: {sid}")

@sio.event
async def disconnect(sid):
    logger.info(f"Socket disconnected: {sid}")

# Tokens and queue positions are read and then written, so only one change may run at a time.
# This works because the app runs as a single process.
queue_lock = asyncio.Lock()

# ============= Password / JWT helpers =============
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False

def create_token(user_id: str, username: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "username": username,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0, "env_password_hash": 0})
    if not user or not user.get("active", True):
        raise HTTPException(status_code=401, detail="User not found or disabled")
    return user

def require_role(*allowed_roles: str):
    async def checker(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user
    return checker

# ============= Models =============
class LoginRequest(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    password: str
    role: Literal["admin", "registration", "judge"]

class UserUpdate(BaseModel):
    password: Optional[str] = None
    active: Optional[bool] = None
    role: Optional[Literal["admin", "registration", "judge"]] = None

class CategoryCreate(BaseModel):
    name: str
    prefix: str
    display_order: int = 0
    active: bool = True

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    prefix: Optional[str] = None
    display_order: Optional[int] = None
    active: Optional[bool] = None

class RegistrationCreate(BaseModel):
    church_name: str
    category_id: str
    incharge_name: str
    mobile: str
    form_key: Optional[str] = Field(default=None, max_length=200)  # set when it comes from the Google Form list

class RegistrationUpdate(BaseModel):
    church_name: Optional[str] = None
    category_id: Optional[str] = None
    incharge_name: Optional[str] = None
    mobile: Optional[str] = None

class ReorderRequest(BaseModel):
    ids: List[str]  # ordered list of registration ids

class ArrangeRequest(BaseModel):
    category_ids: List[str]  # categories in the order they should perform
    keep_first: bool = True  # leave the team on stage where it is

class SettingsUpdate(BaseModel):
    event_title: Optional[str] = None
    logo_url: Optional[str] = None
    banner_url: Optional[str] = None
    announcement: Optional[str] = Field(default=None, max_length=200)

class FormLink(BaseModel):
    url: str = Field(max_length=500)

class GateSwitch(BaseModel):
    enabled: bool

class GateTicketRequest(BaseModel):
    code: str = Field(max_length=100)

class GateRegistration(BaseModel):
    ticket: str = Field(max_length=1000)
    church_name: str = Field(min_length=1, max_length=120)
    category_id: str = Field(max_length=100)
    incharge_name: str = Field(min_length=1, max_length=80)
    mobile: str = Field(max_length=20)

# ============= FastAPI app =============
_fastapi = FastAPI()
api = APIRouter(prefix="/api")

_fastapi.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============= Startup: seed data =============
DEFAULT_CATEGORIES = [
    {"name": "Kaliyal Senior", "prefix": "KAS", "display_order": 1},
    {"name": "Kaliyal Junior", "prefix": "KAJ", "display_order": 2},
    {"name": "Kolattam Senior", "prefix": "KOS", "display_order": 3},
    {"name": "Kolattam Junior", "prefix": "KOJ", "display_order": 4},
    {"name": "Lorry Bavani", "prefix": "LB", "display_order": 5},
    {"name": "Choir", "prefix": "CH", "display_order": 6},
    {"name": "Group Song - Churches", "prefix": "GSC", "display_order": 7},
    {"name": "Group Song - Institutions", "prefix": "GSI", "display_order": 8},
]

DEFAULT_TITLE = "சொத்தவிளை C.S.I. திருச்சபை நடத்தும் 5 வது மாபெரும் களியல் மற்றும் கோலாட்ட போட்டிகள் - 2026"

@_fastapi.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("username", unique=True)
    await db.categories.create_index("prefix", unique=True)
    await db.registrations.create_index("token", unique=True)
    # Sign-ups saved by the version that gave the token only on confirmation
    async for r in db.gate_requests.find({"token": {"$exists": False}}).sort("requested_at", 1):
        cat = await db.categories.find_one({"id": r["category_id"]})
        if cat:
            await db.gate_requests.update_one({"id": r["id"]}, {"$set": {
                "token": await next_token(cat["prefix"]), "category_prefix": cat["prefix"]}})
        else:
            await db.gate_requests.delete_one({"id": r["id"]})

    # Seed users
    default_users = [
        ("ADMIN_USERNAME", "ADMIN_PASSWORD", "admin"),
        ("REGISTRATION_USERNAME", "REGISTRATION_PASSWORD", "registration"),
        ("JUDGE_USERNAME", "JUDGE_PASSWORD", "judge"),
    ]
    for uname_env, pwd_env, role in default_users:
        uname = os.environ.get(uname_env)
        pwd = os.environ.get(pwd_env)
        if not uname or not pwd:
            continue
        existing = await db.users.find_one({"username": uname})
        if existing is None:
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "username": uname,
                "password_hash": hash_password(pwd),
                "env_password_hash": hash_password(pwd),
                "role": role,
                "active": True,
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        elif not verify_password(pwd, existing.get("env_password_hash", "")):
            # Apply the .env password only when it is new, so a password changed
            # in the admin screen is not undone by a restart.
            hashed = hash_password(pwd)
            await db.users.update_one(
                {"username": uname},
                {"$set": {"password_hash": hashed, "env_password_hash": hashed}}
            )

    # Seed categories
    for cat in DEFAULT_CATEGORIES:
        existing = await db.categories.find_one({"prefix": cat["prefix"]})
        if existing is None:
            await db.categories.insert_one({
                "id": str(uuid.uuid4()),
                "name": cat["name"],
                "prefix": cat["prefix"],
                "display_order": cat["display_order"],
                "active": True,
            })

    # Seed settings
    settings = await db.settings.find_one({"id": "main"})
    if settings is None:
        await db.settings.insert_one({
            "id": "main",
            "event_title": DEFAULT_TITLE,
            "logo_url": "",
            "banner_url": "",
        })

    logger.info("Startup seeding complete")
    _fastapi.state.form_task = asyncio.create_task(form_sync_loop())


# ============= Auth Endpoints =============
@api.post("/auth/login")
async def login(body: LoginRequest):
    user = await db.users.find_one({"username": body.username})
    if not user or not user.get("active", True):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["id"], user["username"], user["role"])
    return {
        "token": token,
        "user": {"id": user["id"], "username": user["username"], "role": user["role"]},
    }

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "username": user["username"], "role": user["role"]}


# ============= User Management (admin) =============
@api.get("/users")
async def list_users(_: dict = Depends(require_role("admin"))):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0, "env_password_hash": 0}).to_list(1000)
    return users

@api.post("/users")
async def create_user(body: UserCreate, _: dict = Depends(require_role("admin"))):
    existing = await db.users.find_one({"username": body.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    doc = {
        "id": str(uuid.uuid4()),
        "username": body.username,
        "password_hash": hash_password(body.password),
        "role": body.role,
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    return {"id": doc["id"], "username": doc["username"], "role": doc["role"], "active": True}

@api.patch("/users/{user_id}")
async def update_user(user_id: str, body: UserUpdate, _: dict = Depends(require_role("admin"))):
    update = {}
    if body.password is not None:
        update["password_hash"] = hash_password(body.password)
    if body.active is not None:
        update["active"] = body.active
    if body.role is not None:
        update["role"] = body.role
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.users.update_one({"id": user_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True}

@api.delete("/users/{user_id}")
async def delete_user(user_id: str, current: dict = Depends(require_role("admin"))):
    if user_id == current["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"ok": True}


# ============= Category Management =============
@api.get("/categories")
async def list_categories():
    """Public - needed for registration form and display."""
    cats = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(1000)
    return cats

@api.post("/categories")
async def create_category(body: CategoryCreate, _: dict = Depends(require_role("admin"))):
    existing = await db.categories.find_one({"prefix": body.prefix.upper()})
    if existing:
        raise HTTPException(status_code=400, detail="Prefix already exists")
    doc = {
        "id": str(uuid.uuid4()),
        "name": body.name,
        "prefix": body.prefix.upper(),
        "display_order": body.display_order,
        "active": body.active,
    }
    await db.categories.insert_one(doc)
    await broadcast_update("category")
    doc.pop("_id", None)
    return doc

@api.patch("/categories/{cat_id}")
async def update_category(cat_id: str, body: CategoryUpdate, _: dict = Depends(require_role("admin"))):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if "prefix" in update:
        update["prefix"] = update["prefix"].upper()
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.categories.update_one({"id": cat_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    await broadcast_update("category")
    return {"ok": True}

@api.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, _: dict = Depends(require_role("admin"))):
    # Check if any registration uses it
    used = await db.registrations.find_one({"category_id": cat_id}) or await db.gate_requests.find_one({"category_id": cat_id})
    if used:
        raise HTTPException(status_code=400, detail="Cannot delete: category is in use")
    result = await db.categories.delete_one({"id": cat_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    await broadcast_update("category")
    return {"ok": True}


# ============= Registration =============
async def next_token(category_prefix: str) -> str:
    """Generate next token number for a given category prefix."""
    # Look at all tokens for this prefix (completed ones, and gate sign-ups not confirmed yet), find max
    regs = []
    for collection in (db.registrations, db.gate_requests):
        regs += await collection.find({"category_prefix": category_prefix}, {"_id": 0, "token": 1}).to_list(10000)
    max_n = 0
    for r in regs:
        try:
            n = int(r["token"].split("-")[-1])
            if n > max_n:
                max_n = n
        except (ValueError, IndexError):
            pass
    return f"{category_prefix}-{max_n + 1:03d}"

async def _next_queue_position() -> int:
    """Return next position in waiting queue."""
    last = await db.registrations.find(
        {"status": "waiting"},
        {"_id": 0, "queue_position": 1}
    ).sort("queue_position", -1).limit(1).to_list(1)
    return (last[0]["queue_position"] + 1) if last else 0

async def _next_completed_position() -> int:
    last = await db.registrations.find(
        {"status": "completed"},
        {"_id": 0, "completed_position": 1}
    ).sort("completed_position", -1).limit(1).to_list(1)
    return (last[0]["completed_position"] + 1) if last else 0

@api.get("/registrations")
async def list_registrations(_: dict = Depends(require_role("admin", "registration"))):
    regs = await db.registrations.find({}, {"_id": 0}).sort("registered_at", 1).to_list(10000)
    return regs

@api.post("/registrations")
async def create_registration(body: RegistrationCreate, _: dict = Depends(require_role("admin", "registration"))):
    cat = await db.categories.find_one({"id": body.category_id})
    if not cat:
        raise HTTPException(status_code=400, detail="Invalid category")
    if not cat.get("active", True):
        raise HTTPException(status_code=400, detail="Category is disabled")
    async with queue_lock:
        if body.form_key:
            given = await db.registrations.find_one({"form_key": body.form_key})
            if given:
                raise HTTPException(status_code=409, detail=f"This sign-up already has token {given['token']}")
        doc = {
            "id": str(uuid.uuid4()),
            "token": await next_token(cat["prefix"]),
            "church_name": body.church_name,
            "category_id": body.category_id,
            "category_name": cat["name"],
            "category_prefix": cat["prefix"],
            "incharge_name": body.incharge_name,
            "mobile": body.mobile,
            "form_key": body.form_key,
            "status": "waiting",
            "queue_position": await _next_queue_position(),
            "completed_position": None,
            "registered_at": datetime.now(timezone.utc).isoformat(),
            "completed_at": None,
        }
        await db.registrations.insert_one(doc)
    await broadcast_update("registration")
    doc.pop("_id", None)
    return doc

@api.patch("/registrations/{reg_id}")
async def update_registration(reg_id: str, body: RegistrationUpdate, _: dict = Depends(require_role("admin", "registration"))):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if "category_id" in update:
        cat = await db.categories.find_one({"id": update["category_id"]})
        if not cat:
            raise HTTPException(status_code=400, detail="Invalid category")
        update["category_name"] = cat["name"]
        # Keep original prefix/token to avoid renumbering
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.registrations.update_one({"id": reg_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Registration not found")
    await broadcast_update("registration")
    return {"ok": True}

@api.delete("/registrations/{reg_id}")
async def delete_registration(reg_id: str, _: dict = Depends(require_role("admin", "registration"))):
    async with queue_lock:
        reg = await db.registrations.find_one({"id": reg_id})
        if not reg:
            raise HTTPException(status_code=404, detail="Registration not found")
        await db.registrations.delete_one({"id": reg_id})
        # Compact positions in same list (waiting or completed)
        if reg["status"] == "waiting":
            await _compact_waiting()
        else:
            await _compact_completed()
    await broadcast_update("registration")
    return {"ok": True}

async def _compact_waiting():
    regs = await db.registrations.find(
        {"status": "waiting"}, {"_id": 0, "id": 1}
    ).sort("queue_position", 1).to_list(10000)
    for i, r in enumerate(regs):
        await db.registrations.update_one({"id": r["id"]}, {"$set": {"queue_position": i}})

async def _compact_completed():
    regs = await db.registrations.find(
        {"status": "completed"}, {"_id": 0, "id": 1}
    ).sort("completed_position", 1).to_list(10000)
    for i, r in enumerate(regs):
        await db.registrations.update_one({"id": r["id"]}, {"$set": {"completed_position": i}})

@api.post("/registrations/{reg_id}/complete")
async def mark_completed(reg_id: str, _: dict = Depends(require_role("admin", "judge"))):
    async with queue_lock:
        reg = await db.registrations.find_one({"id": reg_id})
        if not reg:
            raise HTTPException(status_code=404, detail="Registration not found")
        if reg["status"] == "completed":
            raise HTTPException(status_code=400, detail="Already completed")
        completed_pos = await _next_completed_position()
        await db.registrations.update_one(
            {"id": reg_id},
            {"$set": {
                "status": "completed",
                "queue_position": None,
                "completed_position": completed_pos,
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }}
        )
        await _compact_waiting()
    await broadcast_update("registration")
    return {"ok": True}

@api.post("/registrations/{reg_id}/restore")
async def restore_registration(reg_id: str, _: dict = Depends(require_role("admin", "judge"))):
    """Undo a completion: the participant goes back to the front of the queue."""
    async with queue_lock:
        reg = await db.registrations.find_one({"id": reg_id})
        if not reg:
            raise HTTPException(status_code=404, detail="Registration not found")
        if reg["status"] != "completed":
            raise HTTPException(status_code=400, detail="Not completed yet")
        await db.registrations.update_one(
            {"id": reg_id},
            {"$set": {
                "status": "waiting",
                "queue_position": -1,  # ahead of everyone; compacting turns it into 0
                "completed_position": None,
                "completed_at": None,
            }}
        )
        await _compact_waiting()
        await _compact_completed()
    await broadcast_update("registration")
    return {"ok": True}

@api.post("/registrations/{reg_id}/defer")
async def defer_registration(reg_id: str, _: dict = Depends(require_role("admin", "judge"))):
    """Current participant is not here: call the next one and try this one again after them."""
    async with queue_lock:
        first = await db.registrations.find(
            {"status": "waiting"}, {"_id": 0, "id": 1}
        ).sort("queue_position", 1).limit(2).to_list(2)
        if not first or first[0]["id"] != reg_id:
            raise HTTPException(status_code=409, detail="This participant is no longer on stage")
        if len(first) < 2:
            raise HTTPException(status_code=400, detail="Nobody else is waiting")
        await db.registrations.update_one({"id": first[1]["id"]}, {"$set": {"queue_position": 0}})
        await db.registrations.update_one({"id": reg_id}, {"$set": {"queue_position": 1}})
    await broadcast_update("registration")
    return {"ok": True}

@api.post("/registrations/complete-current")
async def complete_current(_: dict = Depends(require_role("admin", "judge"))):
    """Judge convenience: mark position-0 waiting as completed."""
    current = await db.registrations.find_one({"status": "waiting", "queue_position": 0})
    if not current:
        raise HTTPException(status_code=400, detail="No participant currently performing")
    return await mark_completed(current["id"], _)  # type: ignore

@api.post("/registrations/reorder/waiting")
async def reorder_waiting(body: ReorderRequest, _: dict = Depends(require_role("admin"))):
    async with queue_lock:
        for i, rid in enumerate(body.ids):
            await db.registrations.update_one(
                {"id": rid, "status": "waiting"},
                {"$set": {"queue_position": i}}
            )
        await _compact_waiting()  # someone may have been added or completed meanwhile
    await broadcast_update("registration")
    return {"ok": True}

@api.post("/registrations/reorder/by-category")
async def arrange_by_category(body: ArrangeRequest, _: dict = Depends(require_role("admin"))):
    """Groups the queue by category. Teams keep their present order inside each category."""
    async with queue_lock:
        # Remembered, so arranging again after late arrivals uses the same order
        for i, cid in enumerate(body.category_ids):
            await db.categories.update_one({"id": cid}, {"$set": {"display_order": i + 1}})
        rank = {cid: i for i, cid in enumerate(body.category_ids)}
        waiting = await db.registrations.find(
            {"status": "waiting"}, {"_id": 0, "id": 1, "category_id": 1}
        ).sort("queue_position", 1).to_list(10000)
        first = waiting[:1] if body.keep_first else []
        rest = sorted(waiting[len(first):], key=lambda r: rank.get(r["category_id"], len(rank)))
        for i, r in enumerate(first + rest):
            await db.registrations.update_one({"id": r["id"]}, {"$set": {"queue_position": i}})
    await broadcast_update("category")
    await broadcast_update("registration")
    return {"ok": True}

@api.post("/registrations/reorder/completed")
async def reorder_completed(body: ReorderRequest, _: dict = Depends(require_role("admin"))):
    async with queue_lock:
        for i, rid in enumerate(body.ids):
            await db.registrations.update_one(
                {"id": rid, "status": "completed"},
                {"$set": {"completed_position": i}}
            )
        await _compact_completed()
    await broadcast_update("registration")
    return {"ok": True}


# ============= Settings =============
@api.get("/settings")
async def get_settings():
    """Public - needed for public display title/logo."""
    s = await db.settings.find_one({"id": "main"}, {"_id": 0})
    if not s:
        return {"id": "main", "event_title": DEFAULT_TITLE, "logo_url": "", "banner_url": ""}
    return s

@api.patch("/settings")
async def update_settings(body: SettingsUpdate, _: dict = Depends(require_role("admin"))):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    await db.settings.update_one({"id": "main"}, {"$set": update}, upsert=True)
    await broadcast_update("settings")
    return {"ok": True}


# ============= Google Form list =============
# Kept in its own document: the "main" settings are public, but this holds names and phone numbers.
FORM_SYNC_SECONDS = 60
form_lock = asyncio.Lock()

async def sync_form() -> None:
    """Read the sheet again. If that fails, the last good list stays."""
    async with form_lock:
        doc = await db.settings.find_one({"id": "google_form"})
        if not doc or not doc.get("url"):
            return
        now = datetime.now(timezone.utc).isoformat()
        try:
            text = await asyncio.to_thread(google_form.download, doc["sheet_id"], doc["gid"])
            entries = google_form.parse_entries(text)
            update = {"entries": entries, "last_ok": now, "error": ""}
        except google_form.SheetError as e:
            update = {"error": str(e)}
        await db.settings.update_one({"id": "google_form"}, {"$set": update})
    if any(doc.get(k) != update[k] for k in ("entries", "error") if k in update):
        await broadcast_update("form")

async def form_sync_loop():
    while True:
        try:
            await sync_form()
        except Exception:
            logger.exception("Reading the Google Form list failed")
        await asyncio.sleep(FORM_SYNC_SECONDS)

@api.get("/form-list")
async def form_list(_: dict = Depends(require_role("admin", "registration"))):
    doc = await db.settings.find_one({"id": "google_form"}) or {}
    cats = await db.categories.find({"active": True}, {"_id": 0}).sort("display_order", 1).to_list(1000)
    return {
        "connected": bool(doc.get("url")),
        "last_ok": doc.get("last_ok"),
        "error": doc.get("error", ""),
        "entries": [{**e, "category_ids": google_form.match_categories(e["event"], cats)} for e in doc.get("entries", [])],
    }

@api.post("/form-list/refresh")
async def refresh_form_list(user: dict = Depends(require_role("admin", "registration"))):
    await sync_form()
    return await form_list(user)

@api.get("/form-link")
async def get_form_link(_: dict = Depends(require_role("admin"))):
    doc = await db.settings.find_one({"id": "google_form"}) or {}
    return {"url": doc.get("url", ""), "count": len(doc.get("entries", [])), "last_ok": doc.get("last_ok"), "error": doc.get("error", "")}

@api.put("/form-link")
async def set_form_link(body: FormLink, user: dict = Depends(require_role("admin"))):
    """Connect a sheet, or disconnect it with an empty link. A sheet that cannot be read is not saved."""
    url = body.url.strip()
    async with form_lock:
        if url:
            try:
                sheet_id, gid = google_form.parse_sheet_url(url)
                entries = google_form.parse_entries(await asyncio.to_thread(google_form.download, sheet_id, gid))
            except google_form.SheetError as e:
                raise HTTPException(status_code=400, detail=str(e))
            await db.settings.replace_one({"id": "google_form"}, {
                "id": "google_form", "url": url, "sheet_id": sheet_id, "gid": gid, "entries": entries,
                "last_ok": datetime.now(timezone.utc).isoformat(), "error": "",
            }, upsert=True)
        else:
            await db.settings.delete_one({"id": "google_form"})
    await broadcast_update("form")
    return await get_form_link(user)


# ============= Gate: teams register themselves at the entrance =============
# A screen at the entrance shows a QR code that changes every 30 seconds. Scanning it gives the phone a
# ticket for a few minutes to fill in the form, so a photo of the QR sent elsewhere soon stops working.
# Turning the gate off, or on again, makes every older code and ticket useless.
# A sign-up gets its token at once but waits in db.gate_requests, outside the queue, until the team tells
# the desk its token and the desk confirms it.
GATE_CODE_SECONDS = 30
GATE_CODE_GRACE = 2          # the last this many codes still work, so a code lives 60-90 seconds
GATE_TICKET_MINUTES = 15
GATE_TICKET_LIMIT = 4        # registrations one scan can make (a team may enter more than one category)
GATE_TICKET_KEY = hashlib.sha256((JWT_SECRET + ":gate-ticket").encode()).hexdigest()  # never valid as a login

async def _gate() -> dict:
    return await db.settings.find_one({"id": "gate"}, {"_id": 0}) or {"enabled": False}

def _gate_version(gate: dict) -> str:
    return hashlib.sha256(gate.get("secret", "").encode()).hexdigest()[:12]

def _gate_code(secret: str, slot: int) -> str:
    sig = hmac.new(secret.encode(), str(slot).encode(), hashlib.sha256).hexdigest()[:12]
    return f"{slot}.{sig}"

def _gate_code_ok(gate: dict, code: str) -> bool:
    try:
        slot_text, _ = code.split(".", 1)
        slot = int(slot_text)
    except ValueError:
        return False
    now = int(time.time() // GATE_CODE_SECONDS)
    if not (now - GATE_CODE_GRACE <= slot <= now):
        return False
    return hmac.compare_digest(_gate_code(gate["secret"], slot), code)

def _clean_mobile(value: str) -> str:
    digits = re.sub(r"\D", "", value or "")
    return re.sub(r"^(0091|91|0)", "", digits) if len(digits) > 10 else digits

def _norm_name(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()

# Words that people add or leave out when typing a church's name
_CHURCH_FILLER = re.compile(
    r"\b(c\s*\.?\s*s\s*\.?\s*i|church|churches|congregation|the)\b|சி\s*\.?\s*எஸ்\s*\.?\s*ஐ|திருச்சபை|சபை|ஆலயம்",
    re.IGNORECASE,
)

def _church_key(value: str) -> str:
    """'Chothavilai CSI Church', 'chothavilai c.s.i.' and 'Chothavilai' give the same key."""
    key = _CHURCH_FILLER.sub(" ", (value or "").lower())
    key = re.sub(r"[\s.,'\"()/&_-]+", "", key)
    return key or re.sub(r"\s+", "", (value or "").lower())

@api.get("/gate")
async def gate_status(_: dict = Depends(require_role("admin"))):
    return {"enabled": bool((await _gate()).get("enabled"))}

@api.put("/gate")
async def set_gate(body: GateSwitch, _: dict = Depends(require_role("admin"))):
    # A new secret each time, so codes and tickets from before stop working
    await db.settings.replace_one({"id": "gate"}, {
        "id": "gate", "enabled": body.enabled, "secret": secrets.token_hex(32),
        "changed_at": datetime.now(timezone.utc).isoformat(),
    }, upsert=True)
    await broadcast_update("gate")
    return {"enabled": body.enabled}

@api.get("/gate/code")
async def gate_code(_: dict = Depends(require_role("admin", "registration"))):
    """For the screen at the entrance: the code to show now."""
    gate = await _gate()
    if not gate.get("enabled"):
        return {"enabled": False}
    now = time.time()
    slot = int(now // GATE_CODE_SECONDS)
    return {
        "enabled": True,
        "code": _gate_code(gate["secret"], slot),
        "next_in": round(GATE_CODE_SECONDS - now % GATE_CODE_SECONDS, 1),
    }

@api.post("/gate/ticket")
async def gate_ticket(body: GateTicketRequest):
    """Public: a phone that scanned the QR at the entrance gets a short-lived ticket."""
    gate = await _gate()
    if not gate.get("enabled"):
        raise HTTPException(status_code=403, detail="gate_closed")
    if not _gate_code_ok(gate, body.code.strip()):
        raise HTTPException(status_code=400, detail="code_expired")
    expires = datetime.now(timezone.utc) + timedelta(minutes=GATE_TICKET_MINUTES)
    ticket = jwt.encode(
        {"kind": "gate", "v": _gate_version(gate), "jti": uuid.uuid4().hex, "exp": expires},
        GATE_TICKET_KEY, algorithm=JWT_ALGORITHM,
    )
    return {"ticket": ticket, "expires_at": expires.isoformat()}

@api.post("/gate/register")
async def gate_register(body: GateRegistration):
    """Public, with a ticket: a team signs up and waits for the desk. A repeat gets its earlier token or sign-up back."""
    gate = await _gate()
    if not gate.get("enabled"):
        raise HTTPException(status_code=403, detail="gate_closed")
    try:
        claims = jwt.decode(body.ticket, GATE_TICKET_KEY, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="ticket_expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="ticket_invalid")
    if claims.get("kind") != "gate" or claims.get("v") != _gate_version(gate):
        raise HTTPException(status_code=401, detail="ticket_expired")

    church = _norm_name(body.church_name)
    incharge = _norm_name(body.incharge_name)
    mobile = _clean_mobile(body.mobile)
    if not church or not incharge:
        raise HTTPException(status_code=400, detail="missing_fields")
    if not re.fullmatch(r"\d{10}", mobile):
        raise HTTPException(status_code=400, detail="bad_mobile")
    cat = await db.categories.find_one({"id": body.category_id}, {"_id": 0})
    if not cat or not cat.get("active", True):
        raise HTTPException(status_code=400, detail="bad_category")

    async with queue_lock:
        # Same team again (same phone, or same church name) in this category: give back what it has
        key = _church_key(church)
        for collection in (db.registrations, db.gate_requests):
            async for r in collection.find({"category_id": cat["id"]}, {"_id": 0}):
                if r.get("mobile") == mobile or _church_key(r.get("church_name", "")) == key:
                    return {"existing": True, "confirmed": "status" in r, "id": r["id"], "token": r["token"],
                            "church_name": r["church_name"], "category_name": r["category_name"]}
        made = [await c.count_documents({"gate_ticket": claims["jti"]}) for c in (db.registrations, db.gate_requests)]
        if sum(made) >= GATE_TICKET_LIMIT:
            raise HTTPException(status_code=429, detail="too_many")

        doc = {
            "id": str(uuid.uuid4()),
            "token": await next_token(cat["prefix"]),
            "church_name": church,
            "category_id": cat["id"],
            "category_name": cat["name"],
            "category_prefix": cat["prefix"],
            "incharge_name": incharge,
            "mobile": mobile,
            "gate_ticket": claims["jti"],
            "requested_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.gate_requests.insert_one(doc)
    await broadcast_update("gate_request")
    return {"existing": False, "confirmed": False, "id": doc["id"], "token": doc["token"],
            "church_name": church, "category_name": cat["name"]}

@api.get("/gate/requests")
async def list_gate_requests(_: dict = Depends(require_role("admin", "registration"))):
    """Sign-ups waiting for the desk, oldest first."""
    return await db.gate_requests.find({}, {"_id": 0, "gate_ticket": 0}).sort("requested_at", 1).to_list(10000)

@api.get("/gate/requests/{req_id}/status")
async def gate_request_status(req_id: str):
    """Public: lets the team's own phone see whether the desk has confirmed it. Gives no names or numbers."""
    if await db.registrations.find_one({"id": req_id}):
        return {"status": "confirmed"}
    return {"status": "pending" if await db.gate_requests.find_one({"id": req_id}) else "gone"}

@api.post("/gate/requests/{req_id}/approve")
async def approve_gate_request(req_id: str, _: dict = Depends(require_role("admin", "registration"))):
    """The team is at the desk: put it at the end of the queue with the token it already has."""
    async with queue_lock:
        done = await db.registrations.find_one({"id": req_id}, {"_id": 0})
        if done:  # pressed twice, or on two computers
            return done
        req = await db.gate_requests.find_one({"id": req_id}, {"_id": 0})
        if not req:
            raise HTTPException(status_code=404, detail="This sign-up was already removed")
        cat = await db.categories.find_one({"id": req["category_id"]}, {"_id": 0})
        if not cat:
            raise HTTPException(status_code=400, detail="Its category was deleted")
        mobile = req["mobile"]

        # Link it to the team's Google Form sign-up, so the desk sees it as done
        form_key = None
        form = await db.settings.find_one({"id": "google_form"}) or {}
        given = {r["form_key"] for r in await db.registrations.find(
            {"form_key": {"$ne": None}}, {"_id": 0, "form_key": 1}).to_list(10000)}
        for e in form.get("entries", []):
            if (e["key"] not in given and _clean_mobile(e.get("mobile", "")) == mobile
                    and cat["id"] in google_form.match_categories(e.get("event", ""), [cat])):
                form_key = e["key"]
                break

        doc = {
            "id": req_id,  # the phone keeps following the same id
            "token": req["token"],
            "church_name": req["church_name"],
            "category_id": cat["id"],
            "category_name": cat["name"],
            "category_prefix": req["category_prefix"],
            "incharge_name": req["incharge_name"],
            "mobile": mobile,
            "form_key": form_key,
            "source": "gate",
            "gate_ticket": req["gate_ticket"],
            "status": "waiting",
            "queue_position": await _next_queue_position(),
            "completed_position": None,
            "registered_at": datetime.now(timezone.utc).isoformat(),
            "completed_at": None,
        }
        await db.registrations.insert_one(doc)
        await db.gate_requests.delete_one({"id": req_id})
    await broadcast_update("registration")
    doc.pop("_id", None)
    return doc

@api.delete("/gate/requests/{req_id}")
async def delete_gate_request(req_id: str, _: dict = Depends(require_role("admin", "registration"))):
    async with queue_lock:
        await db.gate_requests.delete_one({"id": req_id})
    await broadcast_update("gate_request")
    return {"ok": True}


# ============= Public State =============
# This endpoint needs no login, so list only what the display and judge pages show.
# Never add incharge_name or mobile here.
PUBLIC_REGISTRATION_FIELDS = {
    "_id": 0,
    "id": 1,
    "token": 1,
    "church_name": 1,
    "category_name": 1,
    "status": 1,
    "queue_position": 1,
    "completed_position": 1,
    "completed_at": 1,
}

@api.get("/public/state")
async def public_state():
    """Everything needed for the public display in one call."""
    settings = await db.settings.find_one({"id": "main"}, {"_id": 0}) or {}
    waiting = await db.registrations.find(
        {"status": "waiting"}, PUBLIC_REGISTRATION_FIELDS
    ).sort("queue_position", 1).to_list(10000)
    completed = await db.registrations.find(
        {"status": "completed"}, PUBLIC_REGISTRATION_FIELDS
    ).sort("completed_position", 1).to_list(10000)
    return {
        "settings": settings,
        "now": waiting[0] if len(waiting) >= 1 else None,
        "next": waiting[1] if len(waiting) >= 2 else None,
        "waiting": waiting[2:],
        "completed": completed,
    }


# ============= CSV Export =============
@api.get("/export/csv")
async def export_csv(_: dict = Depends(require_role("admin"))):
    regs = await db.registrations.find({}, {"_id": 0}).sort("registered_at", 1).to_list(10000)
    buf = io.StringIO()
    buf.write("\ufeff")  # lets Excel show Tamil correctly
    writer = csv.writer(buf)
    writer.writerow([
        "Token", "Church", "Category", "Incharge", "Mobile",
        "Registration Time", "Completion Time", "Status"
    ])
    for r in regs:
        writer.writerow([
            r.get("token", ""),
            r.get("church_name", ""),
            r.get("category_name", ""),
            r.get("incharge_name", ""),
            r.get("mobile", ""),
            r.get("registered_at", ""),
            r.get("completed_at", "") or "",
            r.get("status", ""),
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="registrations_{datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")}.csv"'},
    )


# ============= Reset Event =============
@api.post("/reset-event")
async def reset_event(_: dict = Depends(require_role("admin"))):
    async with queue_lock:
        await db.registrations.delete_many({})
        await db.gate_requests.delete_many({})
    await broadcast_update("reset")
    return {"ok": True}


# ============= Stats =============
@api.get("/stats")
async def stats(_: dict = Depends(require_role("admin"))):
    total = await db.registrations.count_documents({})
    waiting = await db.registrations.count_documents({"status": "waiting"})
    completed = await db.registrations.count_documents({"status": "completed"})
    return {"total": total, "waiting": waiting, "completed": completed}


# ============= Health =============
@api.get("/")
async def root():
    return {"message": "Christmas Competition API", "status": "ok"}


_fastapi.include_router(api)

@_fastapi.on_event("shutdown")
async def shutdown():
    task = getattr(_fastapi.state, "form_task", None)
    if task:
        task.cancel()
    client.close()

# Wrap with socketio ASGI app so uvicorn can serve both
app = socketio.ASGIApp(sio, other_asgi_app=_fastapi, socketio_path='api/socketio')
