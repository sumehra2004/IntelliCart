from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from passlib.exc import UnknownHashError
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def _normalize_for_bcrypt(secret: str) -> bytes:
  """
  bcrypt (and the underlying library) hard-limits input to 72 bytes.
  bcrypt will raise if the input is longer than 72 bytes, so we truncate
  deterministically and apply the exact same logic in both hashing and verify.
  """
  raw = secret.encode("utf-8")
  if len(raw) > 72:
    raw = raw[:72]
  return raw


def get_password_hash(password: str) -> str:
  # passlib accepts bytes secrets; we normalize to bcrypt's 72-byte limit.
  return pwd_context.hash(_normalize_for_bcrypt(password))


def verify_password(plain_password: str, hashed_password: str) -> bool:
  try:
    return pwd_context.verify(_normalize_for_bcrypt(plain_password), hashed_password)
  except (ValueError, UnknownHashError):
    # Handles legacy/plain-text or malformed stored password values.
    return False


# Backward-compat alias
def hash_password(password: str) -> str:
  return get_password_hash(password)

