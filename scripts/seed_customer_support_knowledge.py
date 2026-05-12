import asyncio
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
  sys.path.insert(0, str(ROOT))

from app.agents.customer_agent.services.agent import customer_agent_service
from app.db.mongo import close_mongo, connect_mongo, get_db
from app.services.customer_support_seed import seed_customer_support_knowledge


async def main() -> None:
  await connect_mongo()
  try:
    db = get_db()
    counts = await seed_customer_support_knowledge(db)
    print({"seeded": counts})
    indexed = await customer_agent_service.refresh_embeddings(db)
    print({"embeddings_refreshed": True, "documents_indexed": indexed})
  finally:
    await close_mongo()


if __name__ == "__main__":
  asyncio.run(main())
