import asyncio
import sys
from pathlib import Path

# Ensure `app/` is importable when running from repo root.
ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT))

from app.db.mongo import close_mongo, connect_mongo, get_db


async def main() -> None:
  await connect_mongo()
  db = get_db()
  result = await db.users.delete_many({})
  print(f"Deleted {result.deleted_count} user(s) from users collection.")
  await close_mongo()


if __name__ == "__main__":
  asyncio.run(main())
