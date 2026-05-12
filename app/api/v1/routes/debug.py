from fastapi import APIRouter, HTTPException, Query, status

from app.db.mongo import get_db

router = APIRouter()


@router.post("/debug/cleanup-users", status_code=status.HTTP_200_OK)
async def cleanup_users(confirm: bool = Query(False)):
  """
  DEV ONLY: Wipes the entire `users` collection to reset password formats.

  Call once locally:
  POST /api/v1/debug/cleanup-users?confirm=true
  """
  if not confirm:
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="confirm=true is required")

  db = get_db()
  result = await db.users.delete_many({})
  return {"deleted_count": result.deleted_count}


@router.get("/debug/users", status_code=status.HTTP_200_OK)
async def list_users(include_hash_prefix: bool = Query(True)):
  """
  DEV ONLY: Lists users WITHOUT exposing passwords.

  Returns email + whether a password_hash exists, and an optional short hash prefix
  for debugging "plain text vs hashed" mismatches.
  """
  db = get_db()
  docs = await db.users.find({}, {"email": 1, "password_hash": 1, "name": 1}).sort("email", 1).to_list(length=5000)
  out = []
  for d in docs:
    ph = d.get("password_hash")
    prefix = None
    if include_hash_prefix and isinstance(ph, str) and ph:
      prefix = ph[:12]
    out.append(
      {
        "email": d.get("email"),
        "name": d.get("name"),
        "has_password_hash": bool(ph),
        "password_hash_prefix": prefix,
      }
    )
  return {"count": len(out), "users": out}

