import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status

from app.core.auth import get_current_user
from app.core.errors import bad_request, unauthorized
from app.db.mongo import get_db
from app.models.user import UserCreate, UserInDB, UserLogin, UserPublic


router = APIRouter()

ADMIN_EMAIL = "admin@gmail.com"
ADMIN_PASSWORD = "admin123"


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate):
  db = get_db()

  existing = await db.users.find_one({"email": payload.email})
  if existing:
    bad_request("Email already registered. Please use a different email.")

  user_id = str(uuid.uuid4())
  doc = {
    "_id": user_id,
    "name": payload.name,
    "email": payload.email,
    # TEMPORARY DEBUG: store plain-text password to validate end-to-end connectivity.
    # Do not use in production.
    "password": payload.password,
  }
  await db.users.insert_one(doc)

  return {"message": "User created successfully"}


@router.post("/login")
async def login(payload: UserLogin):
  db = get_db()
  email = str(payload.email).strip().lower()

  if email == ADMIN_EMAIL and payload.password == ADMIN_PASSWORD:
    await db.login_events.insert_one(
      {
        "email": ADMIN_EMAIL,
        "name": "Admin",
        "role": "admin",
        "timestamp": datetime.now(timezone.utc),
      }
    )
    return {
      "status": "success",
      "user": {
        "name": "Admin",
        "email": ADMIN_EMAIL,
        "role": "admin",
        "is_admin": True,
      },
    }

  doc = await db.users.find_one({"email": email})
  if not doc:
    unauthorized("Invalid Email or Password")

  if doc.get("blocked"):
    unauthorized("This account is blocked. Please contact support.")

  if doc.get("password") != payload.password:
    unauthorized("Invalid Email or Password")

  await db.login_events.insert_one(
    {
      "email": doc.get("email"),
      "name": doc.get("name") or email.split("@")[0],
      "role": "customer",
      "timestamp": datetime.now(timezone.utc),
    }
  )

  return {
    "status": "success",
    "user": {
      "name": (doc.get("name") or email.split("@")[0]),
      "email": doc.get("email"),
      "role": "customer",
      "is_admin": False,
    },
  }


@router.get("/me")
async def me(current_user: UserInDB = Depends(get_current_user)):
  return {
    "id": current_user.id,
    "name": current_user.name,
    "email": current_user.email,
    "is_admin": current_user.is_admin,
  }
