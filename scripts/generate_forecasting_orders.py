import asyncio
import random
import sys
from datetime import datetime, time, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT))

from app.db.mongo import close_mongo, connect_mongo, get_db


ORDER_COUNT = 750
HISTORY_DAYS = 180
CUSTOMER_COUNT = 90


def weighted_quantity() -> int:
  return random.choices([1, 2, 3, 4, 5, 6], weights=[46, 28, 13, 7, 4, 2], k=1)[0]


def demand_multiplier(day: datetime) -> float:
  multiplier = 1.0
  if day.weekday() in (5, 6):
    multiplier += random.uniform(0.35, 0.80)
  if day.weekday() == 1:
    multiplier -= random.uniform(0.10, 0.28)
  if 25 <= day.day <= 31 or 1 <= day.day <= 5:
    multiplier += random.uniform(0.15, 0.45)
  if random.random() < 0.08:
    multiplier += random.uniform(0.45, 1.10)
  if random.random() < 0.10:
    multiplier -= random.uniform(0.25, 0.55)
  return max(multiplier, 0.25)


def random_timestamp(day_offset: int) -> datetime:
  base = datetime.now(timezone.utc) - timedelta(days=day_offset)
  hour = random.choices(
    [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
    weights=[3, 5, 7, 8, 6, 5, 5, 6, 7, 10, 12, 12, 8, 4],
    k=1,
  )[0]
  return datetime.combine(
    base.date(),
    time(hour=hour, minute=random.randint(0, 59), second=random.randint(0, 59)),
    tzinfo=timezone.utc,
  )


def build_order(products: list[dict], timestamp: datetime, customer_index: int) -> dict:
  item_count = random.choices([1, 2, 3, 4], weights=[56, 28, 12, 4], k=1)[0]
  picked = random.sample(products, k=min(item_count, len(products)))
  multiplier = demand_multiplier(timestamp)

  items = []
  total = 0
  for product in picked:
    base_quantity = weighted_quantity()
    quantity = max(1, round(base_quantity * multiplier))
    price = int(product.get("price") or 0)
    if price <= 0:
      price = random.randint(499, 4999)
    line_total = price * quantity
    total += line_total
    image = str(product.get("image") or "")
    items.append(
      {
        "product_id": str(product.get("_id")),
        "name": str(product.get("name") or "Product"),
        "image_url": image,
        "image": image,
        "price": price,
        "quantity": quantity,
      }
    )

  user_email = f"forecast.customer{customer_index:03d}@example.com"
  status = random.choices(
    ["Delivered", "Processing", "Shipped", "Pending", "Cancelled"],
    weights=[66, 13, 10, 8, 3],
    k=1,
  )[0]

  return {
    "user_email": user_email,
    "shipping_details": {
      "name": f"Forecast Customer {customer_index:03d}",
      "email": user_email,
      "location": random.choice(
        [
          "Bengaluru, Karnataka",
          "Mumbai, Maharashtra",
          "Delhi, NCR",
          "Hyderabad, Telangana",
          "Pune, Maharashtra",
          "Chennai, Tamil Nadu",
        ]
      ),
    },
    "payment_method": {
      "method": random.choice(["UPI", "Card", "Cash on Delivery"]),
      "upi_id": None,
      "card_number": None,
    },
    "items": items,
    "total_amount": int(total),
    "status": status,
    "timestamp": timestamp,
  }


async def main() -> None:
  random.seed()
  await connect_mongo()
  db = get_db()

  products = await db.products.find({}).to_list(length=1000)
  if not products:
    raise RuntimeError("No products found. Seed products before generating forecasting orders.")

  orders = []
  day_weights = []
  for day_offset in range(HISTORY_DAYS):
    day = datetime.now(timezone.utc) - timedelta(days=day_offset)
    weight = demand_multiplier(day)
    day_weights.append((day_offset, weight))

  offsets = random.choices(
    [offset for offset, _ in day_weights],
    weights=[weight for _, weight in day_weights],
    k=ORDER_COUNT,
  )

  for offset in offsets:
    timestamp = random_timestamp(offset)
    customer_index = random.randint(1, CUSTOMER_COUNT)
    orders.append(build_order(products, timestamp, customer_index))

  orders.sort(key=lambda doc: doc["timestamp"])
  result = await db.orders.insert_many(orders)
  print(f"Inserted {len(result.inserted_ids)} forecasting order records into MongoDB orders collection.")
  print(f"Date range: {orders[0]['timestamp'].date()} to {orders[-1]['timestamp'].date()}")
  await close_mongo()


if __name__ == "__main__":
  asyncio.run(main())
