from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from langchain_core.documents import Document

from app.services.anomaly_detection import build_anomaly_detection
from app.services.demand_forecasting import build_demand_forecast


def _clean(value: Any) -> str:
  if value is None:
    return ""
  if isinstance(value, datetime):
    return value.isoformat()
  return str(value).strip()


def _money(value: Any) -> str:
  try:
    return f"Rs. {float(value):,.0f}"
  except (TypeError, ValueError):
    return _clean(value) or "Rs. 0"


def _document(content: str, **metadata: Any) -> Document:
  safe_metadata = {key: _clean(value) for key, value in metadata.items() if value is not None}
  return Document(page_content=content.strip(), metadata=safe_metadata)


def _serialize_cached(payload: dict[str, Any]) -> dict[str, Any]:
  out = dict(payload)
  generated_at = out.get("generated_at")
  if isinstance(generated_at, datetime):
    out["generated_at"] = generated_at.isoformat()
  return out


async def _get_forecast(db) -> dict[str, Any]:
  cached = await db.forecast_cache.find_one({"_id": "demand_forecast"})
  if cached and cached.get("payload"):
    return _serialize_cached(cached["payload"])
  try:
    payload = await build_demand_forecast(db)
  except Exception as exc:
    return {
      "summary": {},
      "product_demand_trends": [],
      "category_demand": [],
      "next_30_days_sales": [],
      "next_30_days_revenue": [],
      "ai_insights": [f"Demand forecast is unavailable: {exc}"],
    }
  await db.forecast_cache.update_one(
    {"_id": "demand_forecast"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return _serialize_cached(payload)


async def _get_anomaly_detection(db) -> dict[str, Any]:
  cached = await db.ml_cache.find_one({"_id": "anomaly_detection"})
  if cached and cached.get("payload"):
    return dict(cached["payload"])
  try:
    payload = await build_anomaly_detection(db, retrain=False)
  except Exception as exc:
    return {
      "summary": {},
      "suspicious_orders": [],
      "high_risk_transactions": [],
      "anomaly_trends": [],
      "fraud_alerts": [f"Anomaly detection is unavailable: {exc}"],
    }
  await db.ml_cache.update_one(
    {"_id": "anomaly_detection"},
    {"$set": {"payload": payload, "updated_at": payload["generated_at"]}},
    upsert=True,
  )
  return payload


async def build_analytics_snapshot(db) -> dict[str, Any]:
  products = await db.products.find({}).to_list(length=1000)
  orders = await db.orders.find({}).sort("timestamp", -1).to_list(length=5000)
  forecast = await _get_forecast(db)
  anomaly = await _get_anomaly_detection(db)

  product_by_id = {str(product.get("_id")): product for product in products}
  revenue_by_category = defaultdict(float)
  units_by_product = defaultdict(int)
  revenue_by_product = defaultdict(float)
  daily_revenue = defaultdict(float)
  order_values = []

  for order in orders:
    total = float(order.get("total_amount") or 0)
    order_values.append(total)
    day = _clean(order.get("timestamp"))[:10] or "Unknown"
    daily_revenue[day] += total

    for item in order.get("items") or []:
      product_id = str(item.get("product_id") or "")
      quantity = int(item.get("quantity") or 0)
      price = float(item.get("price") or 0)
      product = product_by_id.get(product_id) or {}
      category = product.get("category") or "Uncategorized"
      units_by_product[product_id] += quantity
      revenue_by_product[product_id] += price * quantity
      revenue_by_category[category] += price * quantity

  top_products = []
  for product_id, units in sorted(units_by_product.items(), key=lambda row: row[1], reverse=True)[:10]:
    product = product_by_id.get(product_id) or {}
    top_products.append(
      {
        "product_id": product_id,
        "name": product.get("name") or "Unknown product",
        "category": product.get("category") or "Uncategorized",
        "units_sold": units,
        "revenue": round(revenue_by_product[product_id], 2),
        "stock": int(product.get("stock") or 0),
      }
    )

  low_stock = sorted(
    [
      {
        "product_id": str(product.get("_id")),
        "name": product.get("name") or "Unknown product",
        "category": product.get("category") or "Uncategorized",
        "stock": int(product.get("stock") or 0),
      }
      for product in products
      if int(product.get("stock") or 0) <= 10
    ],
    key=lambda row: row["stock"],
  )[:15]

  average_order_value = round(sum(order_values) / len(order_values), 2) if order_values else 0
  return {
    "generated_at": datetime.now(timezone.utc).isoformat(),
    "summary": {
      "total_products": len(products),
      "total_orders": len(orders),
      "total_revenue": round(sum(order_values), 2),
      "average_order_value": average_order_value,
    },
    "top_products": top_products,
    "category_revenue": [
      {"category": category, "revenue": round(revenue, 2)}
      for category, revenue in sorted(revenue_by_category.items(), key=lambda row: row[1], reverse=True)
    ],
    "daily_revenue": [
      {"date": day, "revenue": round(revenue, 2)}
      for day, revenue in sorted(daily_revenue.items())[-30:]
    ],
    "low_stock": low_stock,
    "forecast": forecast,
    "anomaly_detection": anomaly,
  }


def build_analytics_documents(snapshot: dict[str, Any]) -> list[Document]:
  summary = snapshot.get("summary") or {}
  forecast = snapshot.get("forecast") or {}
  anomaly = snapshot.get("anomaly_detection") or {}
  forecast_summary = forecast.get("summary") or {}
  anomaly_summary = anomaly.get("summary") or {}

  documents = [
    _document(
      "\n".join(
        [
          "Executive ecommerce analytics summary",
          f"Total revenue: {_money(summary.get('total_revenue'))}",
          f"Total orders: {summary.get('total_orders', 0)}",
          f"Total products: {summary.get('total_products', 0)}",
          f"Average order value: {_money(summary.get('average_order_value'))}",
          f"Generated at: {snapshot.get('generated_at')}",
        ]
      ),
      source="analytics_summary",
      title="Executive Summary",
    )
  ]

  top_product_lines = [
    f"{item['name']} in {item['category']}: {item['units_sold']} units, {_money(item['revenue'])} revenue, stock {item['stock']}"
    for item in snapshot.get("top_products") or []
  ]
  documents.append(
    _document(
      "Trending products by sold units and revenue\n" + ("\n".join(top_product_lines) or "No product sales data available."),
      source="sales_analytics",
      title="Trending Products",
    )
  )

  category_lines = [
    f"{item['category']}: {_money(item['revenue'])}"
    for item in snapshot.get("category_revenue") or []
  ]
  documents.append(
    _document(
      "Category revenue ranking\n" + ("\n".join(category_lines) or "No category revenue data available."),
      source="revenue_analytics",
      title="Category Revenue",
    )
  )

  low_stock_lines = [
    f"{item['name']} in {item['category']}: {item['stock']} units left"
    for item in snapshot.get("low_stock") or []
  ]
  forecast_product_lines = [
    f"{item.get('name')}: {item.get('units_sold', 0)} units sold, {_money(item.get('revenue'))} historical revenue"
    for item in forecast.get("product_demand_trends") or []
  ]
  documents.append(
    _document(
      "\n".join(
        [
          "Inventory and stock recommendations context",
          "Low stock products:",
          "\n".join(low_stock_lines) or "No low stock products.",
          "Forecast product demand trends:",
          "\n".join(forecast_product_lines) or "No forecast product demand trends.",
        ]
      ),
      source="inventory_analytics",
      title="Inventory Risk and Stock Actions",
    )
  )

  documents.append(
    _document(
      "\n".join(
        [
          "Demand forecasting output",
          f"Predicted units next 7 days: {forecast_summary.get('predicted_units_7_days', 'Not available')}",
          f"Predicted units next 30 days: {forecast_summary.get('predicted_units_30_days', 'Not available')}",
          f"Predicted revenue next 7 days: {_money(forecast_summary.get('predicted_revenue_7_days'))}",
          f"Predicted revenue next 30 days: {_money(forecast_summary.get('predicted_revenue_30_days'))}",
          f"Top forecast category: {forecast_summary.get('top_category', 'Not available')}",
          f"Top forecast product: {forecast_summary.get('top_product', 'Not available')}",
          "Insights:",
          "\n".join(str(item) for item in forecast.get("ai_insights") or []),
        ]
      ),
      source="demand_forecasting",
      title="Demand Forecast",
    )
  )

  suspicious_lines = [
    f"Order {item.get('order_id')}: {_money(item.get('total_amount'))}, risk {item.get('anomaly_score')}, {item.get('risk_level')} risk, {item.get('payment_status')} payment"
    for item in (anomaly.get("suspicious_orders") or [])[:12]
  ]
  documents.append(
    _document(
      "\n".join(
        [
          "Anomaly detection and suspicious transaction output",
          f"Orders scored: {anomaly_summary.get('total_orders_scored', 'Not available')}",
          f"Suspicious orders: {anomaly_summary.get('suspicious_orders', 'Not available')}",
          f"High risk transactions: {anomaly_summary.get('high_risk_transactions', 'Not available')}",
          f"Average anomaly score: {anomaly_summary.get('average_anomaly_score', 'Not available')}",
          "Suspicious orders:",
          "\n".join(suspicious_lines) or "No suspicious orders found.",
          "Fraud alerts:",
          "\n".join(str(item) for item in anomaly.get("fraud_alerts") or []),
        ]
      ),
      source="anomaly_detection",
      title="Suspicious Transactions",
    )
  )

  daily_lines = [
    f"{item['date']}: {_money(item['revenue'])}"
    for item in snapshot.get("daily_revenue") or []
  ]
  documents.append(
    _document(
      "Daily revenue trend for recent 30 days\n" + ("\n".join(daily_lines) or "No daily revenue data available."),
      source="trend_analysis",
      title="Daily Revenue Trend",
    )
  )

  return documents

