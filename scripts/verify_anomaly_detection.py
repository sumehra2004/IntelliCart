import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT))

from app.db.mongo import close_mongo, connect_mongo, get_db
from app.services.anomaly_detection import build_anomaly_detection


async def main() -> None:
  await connect_mongo()
  payload = await build_anomaly_detection(get_db(), retrain=True)
  print(payload["summary"])
  await close_mongo()


if __name__ == "__main__":
  asyncio.run(main())
