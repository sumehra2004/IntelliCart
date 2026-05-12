from typing import Optional

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.core.config import settings


_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def connect_mongo() -> None:
  global _client, _db
  if _client is not None and _db is not None:
    return
  _client = AsyncIOMotorClient(settings.MONGODB_URL)
  _db = _client[settings.MONGODB_DB]

  await _db.users.create_index("email", unique=True)
  await _db.products.create_index("category")
  await _db.carts.create_index("user_id", unique=True)
  await _db.orders.create_index("user_id")
  await _db.reviews.create_index("product_id")
  await _db.reviews.create_index("order_id")
  await _db.reviews.create_index("user_id")
  await _db.reviews.create_index("user_email")
  await _db.reviews.create_index("sentiment")
  await _db.reviews.create_index(
    [("user_id", 1), ("order_id", 1), ("product_id", 1)],
    unique=True,
    partialFilterExpression={
      "user_id": {"$exists": True},
      "order_id": {"$exists": True},
      "product_id": {"$exists": True},
    },
  )
  await _db.reviews.create_index("created_at")
  await _db.faqs.create_index("slug", unique=True)
  await _db.support_knowledge.create_index("slug", unique=True)


async def close_mongo() -> None:
  global _client, _db
  if _client is not None:
    _client.close()
  _client = None
  _db = None


def get_db() -> AsyncIOMotorDatabase:
  if _db is None:
    raise RuntimeError("MongoDB not initialized. Did you call connect_mongo()?")
  return _db
