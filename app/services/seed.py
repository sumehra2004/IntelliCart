from app.db.mongo import get_db
from app.services.seed_data import seed_products


async def seed_products_if_empty() -> None:
  db = get_db()
  docs = seed_products()
  for doc in docs:
    await db.products.update_one({"_id": doc["_id"]}, {"$setOnInsert": doc}, upsert=True)
