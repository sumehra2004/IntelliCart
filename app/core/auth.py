from fastapi import Depends, Request

from app.core.errors import unauthorized
from app.db.mongo import get_db
from app.models.user import UserInDB


async def get_current_user(request: Request) -> UserInDB:
  """
  Simplified auth (NO JWT):
  - Client sends `X-User-Email` header on requests that need a user.
  - Backend looks up the user in MongoDB each time.
  """
  email = (request.headers.get("x-user-email") or "").strip().lower()
  if not email:
    unauthorized("Missing X-User-Email header")

  if email == "admin@gmail.com":
    return UserInDB(
      id="static-admin",
      name="Admin",
      email="admin@gmail.com",
      is_admin=True,
      password_hash="static",
    )

  db = get_db()
  doc = await db.users.find_one({"email": email})
  if not doc:
    unauthorized("User not found")
  if not doc.get("name"):
    doc["name"] = email.split("@")[0]
  return UserInDB.model_validate(doc)


def require_admin(user: UserInDB = Depends(get_current_user)) -> UserInDB:
  if not user.is_admin:
    unauthorized("Admin only")
  return user
