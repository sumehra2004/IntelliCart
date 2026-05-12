from collections import defaultdict

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.auth import require_admin
from app.core.errors import not_found
from app.db.mongo import get_db
from app.services.anomaly_detection import build_anomaly_detection
from app.services.demand_forecasting import build_demand_forecast


router = APIRouter()


class OrderStatusUpdate(BaseModel):
  status: str = Field(pattern="^(Pending|Processing|Shipped|Delivered|Cancelled)$")


class UserStatusUpdate(BaseModel):
  blocked: bool


def serialize_forecast(payload: dict) -> dict:
  out = dict(payload)
  generated_at = out.get("generated_at")
  if generated_at is not None:
    out["generated_at"] = generated_at.isoformat()
  return out


def serialize_cached_payload(payload: dict) -> dict:
  return dict(payload)


def clean_id(doc: dict) -> dict:
  out = dict(doc)
  if "_id" in out:
    out["id"] = str(out.pop("_id"))
  return out


@router.get("/dashboard")
async def dashboard(_admin=Depends(require_admin)):
  db = get_db()

  products = [clean_id(d) for d in await db.products.find({}).to_list(length=1000)]
  orders_raw = await db.orders.find({}).sort("timestamp", -1).to_list(length=500)
  users_raw = await db.users.find({}, {"password": 0, "password_hash": 0}).to_list(length=500)
  logins_raw = await db.login_events.find({}).sort("timestamp", -1).to_list(length=500)
  reviews_raw = await db.reviews.find({}).sort("created_at", -1).to_list(length=500)

  orders = []
  demand_by_product = defaultdict(int)
  revenue_by_category = defaultdict(int)
  order_values = []
  daily_revenue = defaultdict(int)
  sentiment_counts = defaultdict(int)
  sentiment_timeline = defaultdict(lambda: {"positive": 0, "negative": 0, "neutral": 0})

  product_by_id = {str(p.get("id")): p for p in products}

  for doc in orders_raw:
    order = clean_id(doc)
    order["order_id"] = order["id"]
    order_values.append(int(order.get("total_amount", 0)))
    day_key = str(order.get("timestamp", ""))[:10] or "Unknown"
    daily_revenue[day_key] += int(order.get("total_amount", 0))

    for item in order.get("items") or []:
      product_id = str(item.get("product_id", ""))
      qty = int(item.get("quantity", 1))
      price = int(item.get("price", 0))
      product = product_by_id.get(product_id, {})
      category = product.get("category") or "Uncategorized"
      demand_by_product[product_id] += qty
      revenue_by_category[category] += price * qty
    orders.append(order)

  reviews = []
  for doc in reviews_raw:
    review = clean_id(doc)
    raw_sentiment = review.get("sentiment") or "neutral"
    sentiment = raw_sentiment.get("label") if isinstance(raw_sentiment, dict) else raw_sentiment
    sentiment = str(sentiment or "neutral").lower()
    sentiment = sentiment if sentiment in {"positive", "negative", "neutral"} else "neutral"
    if "review_text" not in review and "text" in review:
      review["review_text"] = review.get("text")
    if "confidence_scores" not in review and isinstance(raw_sentiment, dict):
      review["confidence_scores"] = raw_sentiment.get("confidence_scores") or {}
    sentiment_counts[sentiment] += 1
    day_key = str(review.get("timestamp") or review.get("created_at") or "")[:10] or "Unknown"
    sentiment_timeline[day_key][sentiment] += 1
    reviews.append(review)

  average_order_value = round(sum(order_values) / len(order_values), 2) if order_values else 0
  review_total = len(reviews)
  positive_percentage = round((sentiment_counts["positive"] / review_total) * 100, 1) if review_total else 0
  negative_percentage = round((sentiment_counts["negative"] / review_total) * 100, 1) if review_total else 0
  anomaly_threshold = average_order_value * 2 if average_order_value else 0
  anomalies = [
    o for o in orders
    if anomaly_threshold and int(o.get("total_amount", 0)) >= anomaly_threshold
  ]

  demand_forecast = []
  for product_id, sold in sorted(demand_by_product.items(), key=lambda x: x[1], reverse=True)[:8]:
    product = product_by_id.get(product_id, {})
    demand_forecast.append(
      {
        "product_id": product_id,
        "name": product.get("name") or "Unknown product",
        "category": product.get("category") or "Uncategorized",
        "sold_units": sold,
        "forecast_next_week": max(sold + round(sold * 0.25), 1),
      }
    )

  if not demand_forecast:
    demand_forecast = [
      {
        "product_id": str(p.get("id")),
        "name": p.get("name"),
        "category": p.get("category"),
        "sold_units": 0,
        "forecast_next_week": 1,
      }
      for p in products[:8]
    ]

  return {
    "summary": {
      "total_products": len(products),
      "total_orders": len(orders),
      "total_users": len(users_raw),
      "total_revenue": sum(order_values),
      "average_order_value": average_order_value,
      "anomaly_count": len(anomalies),
      "total_reviews": review_total,
      "positive_review_percentage": positive_percentage,
      "negative_review_percentage": negative_percentage,
    },
    "demand_forecast": demand_forecast,
    "category_analysis": [
      {"category": k, "revenue": v}
      for k, v in sorted(revenue_by_category.items(), key=lambda x: x[1], reverse=True)
    ],
    "daily_revenue": [
      {"date": k, "revenue": v}
      for k, v in sorted(daily_revenue.items())
    ],
    "anomalies": anomalies[:20],
    "users": [clean_id(u) for u in users_raw],
    "login_events": [clean_id(e) for e in logins_raw],
    "orders": orders,
    "products": products,
    "reviews": reviews,
    "review_sentiment": {
      "total": review_total,
      "positive_percentage": positive_percentage,
      "negative_percentage": negative_percentage,
      "neutral_percentage": round((sentiment_counts["neutral"] / review_total) * 100, 1) if review_total else 0,
      "counts": {
        "positive": sentiment_counts["positive"],
        "negative": sentiment_counts["negative"],
        "neutral": sentiment_counts["neutral"],
      },
      "timeline": [
        {"date": k, **v}
        for k, v in sorted(sentiment_timeline.items())
      ],
    },
  }


@router.get("/forecasting")
async def demand_forecasting(_admin=Depends(require_admin)):
  db = get_db()
  cached = await db.forecast_cache.find_one({"_id": "demand_forecast"})
  if cached and cached.get("payload"):
    return serialize_forecast(cached["payload"])

  payload = await build_demand_forecast(db)
  await db.forecast_cache.update_one(
    {"_id": "demand_forecast"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return serialize_forecast(payload)


@router.post("/forecasting/refresh")
async def refresh_demand_forecasting(_admin=Depends(require_admin)):
  db = get_db()
  payload = await build_demand_forecast(db)
  await db.forecast_cache.update_one(
    {"_id": "demand_forecast"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return serialize_forecast(payload)


@router.get("/anomaly-detection")
async def anomaly_detection_analytics(_admin=Depends(require_admin)):
  db = get_db()
  cached = await db.ml_cache.find_one({"_id": "anomaly_detection"})
  if cached and cached.get("payload"):
    return serialize_cached_payload(cached["payload"])

  payload = await build_anomaly_detection(db, retrain=False)
  await db.ml_cache.update_one(
    {"_id": "anomaly_detection"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return payload


@router.get("/anomaly-detection/predict")
async def anomaly_detection_predict(_admin=Depends(require_admin)):
  db = get_db()
  payload = await build_anomaly_detection(db, retrain=False)
  return {
    "generated_at": payload["generated_at"],
    "summary": payload["summary"],
    "suspicious_orders": payload["suspicious_orders"],
  }


@router.post("/anomaly-detection/retrain")
async def retrain_anomaly_detection(_admin=Depends(require_admin)):
  db = get_db()
  payload = await build_anomaly_detection(db, retrain=True)
  await db.ml_cache.update_one(
    {"_id": "anomaly_detection"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return payload


@router.patch("/orders/{order_id}/status")
async def update_order_status(order_id: str, payload: OrderStatusUpdate, _admin=Depends(require_admin)):
  from bson import ObjectId

  db = get_db()
  query = {"_id": ObjectId(order_id)} if ObjectId.is_valid(order_id) else {"_id": order_id}
  res = await db.orders.update_one(query, {"$set": {"status": payload.status}})
  if res.matched_count == 0:
    not_found("Order not found")
  return {"ok": True, "order_id": order_id, "status": payload.status}


@router.patch("/users/{user_id}/status")
async def update_user_status(user_id: str, payload: UserStatusUpdate, _admin=Depends(require_admin)):
  db = get_db()
  res = await db.users.update_one({"_id": user_id}, {"$set": {"blocked": payload.blocked}})
  if res.matched_count == 0:
    not_found("User not found")
  return {"ok": True, "user_id": user_id, "blocked": payload.blocked}


@router.delete("/users/{user_id}")
async def delete_user(user_id: str, _admin=Depends(require_admin)):
  db = get_db()
  res = await db.users.delete_one({"_id": user_id})
  if res.deleted_count == 0:
    not_found("User not found")
  return {"ok": True}
