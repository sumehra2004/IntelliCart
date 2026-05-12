from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException, status


def _as_utc_datetime(value: Any) -> datetime | None:
  if isinstance(value, datetime):
    if value.tzinfo is None:
      return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)
  return None


def _date_key(value: datetime) -> str:
  return value.date().isoformat()


def _fit_prophet(points: list[dict[str, Any]], periods: int) -> list[dict[str, Any]]:
  if len(points) < 2:
    return []

  try:
    import pandas as pd
    from prophet import Prophet
  except ModuleNotFoundError as exc:
    raise HTTPException(
      status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
      detail="Prophet is not installed in the active Python environment. Install requirements in a Python environment with Windows long paths enabled.",
    ) from exc

  frame = pd.DataFrame(points).rename(columns={"date": "ds", "value": "y"})
  frame["ds"] = pd.to_datetime(frame["ds"])

  model = Prophet(
    daily_seasonality=False,
    weekly_seasonality=True,
    yearly_seasonality=False,
    seasonality_mode="multiplicative",
  )
  model.add_seasonality(name="monthly", period=30.5, fourier_order=5)
  model.fit(frame)

  future = model.make_future_dataframe(periods=periods, freq="D")
  forecast = model.predict(future).tail(periods)

  out = []
  for _, row in forecast.iterrows():
    predicted = max(float(row["yhat"]), 0)
    out.append(
      {
        "date": row["ds"].date().isoformat(),
        "predicted": round(predicted, 2),
        "lower": round(max(float(row["yhat_lower"]), 0), 2),
        "upper": round(max(float(row["yhat_upper"]), 0), 2),
      }
    )
  return out


async def build_demand_forecast(db) -> dict[str, Any]:
  start = datetime.now(timezone.utc) - timedelta(days=180)
  orders = await db.orders.find({"timestamp": {"$gte": start}}).sort("timestamp", 1).to_list(length=5000)
  products = await db.products.find({}).to_list(length=1000)
  product_by_id = {str(p.get("_id")): p for p in products}

  daily_units = defaultdict(int)
  daily_revenue = defaultdict(float)
  product_units = defaultdict(int)
  product_revenue = defaultdict(float)
  category_units = defaultdict(int)

  for order in orders:
    timestamp = _as_utc_datetime(order.get("timestamp"))
    if not timestamp:
      continue
    day = _date_key(timestamp)
    order_total = float(order.get("total_amount") or 0)
    daily_revenue[day] += order_total

    for item in order.get("items") or []:
      product_id = str(item.get("product_id") or "")
      quantity = int(item.get("quantity") or 0)
      price = float(item.get("price") or 0)
      if quantity <= 0:
        continue

      daily_units[day] += quantity
      product_units[product_id] += quantity
      product_revenue[product_id] += price * quantity
      product = product_by_id.get(product_id) or {}
      category_units[str(product.get("category") or "Uncategorized")] += quantity

  sales_points = [{"date": day, "value": units} for day, units in sorted(daily_units.items())]
  revenue_points = [{"date": day, "value": revenue} for day, revenue in sorted(daily_revenue.items())]

  sales_forecast_30 = _fit_prophet(sales_points, 30)
  revenue_forecast_30 = _fit_prophet(revenue_points, 30)

  top_products = []
  for product_id, units in sorted(product_units.items(), key=lambda row: row[1], reverse=True)[:10]:
    product = product_by_id.get(product_id) or {}
    top_products.append(
      {
        "product_id": product_id,
        "name": product.get("name") or "Unknown product",
        "category": product.get("category") or "Uncategorized",
        "units_sold": units,
        "revenue": round(product_revenue[product_id], 2),
      }
    )

  total_predicted_7 = round(sum(item["predicted"] for item in sales_forecast_30[:7]), 2)
  total_predicted_30 = round(sum(item["predicted"] for item in sales_forecast_30), 2)
  revenue_predicted_7 = round(sum(item["predicted"] for item in revenue_forecast_30[:7]), 2)
  revenue_predicted_30 = round(sum(item["predicted"] for item in revenue_forecast_30), 2)

  best_category = max(category_units.items(), key=lambda row: row[1])[0] if category_units else "Not available"
  insight = (
    f"{best_category} is the strongest demand category. Keep stock coverage high for top products."
    if top_products
    else "Add historical orders to unlock Prophet demand forecasting insights."
  )

  return {
    "generated_at": datetime.now(timezone.utc),
    "history_days": 180,
    "order_count": len(orders),
    "training_points": len(sales_points),
    "next_7_days_sales": sales_forecast_30[:7],
    "next_30_days_sales": sales_forecast_30,
    "next_7_days_revenue": revenue_forecast_30[:7],
    "next_30_days_revenue": revenue_forecast_30,
    "summary": {
      "predicted_units_7_days": total_predicted_7,
      "predicted_units_30_days": total_predicted_30,
      "predicted_revenue_7_days": revenue_predicted_7,
      "predicted_revenue_30_days": revenue_predicted_30,
      "top_category": best_category,
      "top_product": top_products[0]["name"] if top_products else "Not available",
    },
    "product_demand_trends": top_products,
    "category_demand": [
      {"category": category, "units": units}
      for category, units in sorted(category_units.items(), key=lambda row: row[1], reverse=True)
    ],
    "ai_insights": [
      insight,
      "Weekend uplift is included through Prophet weekly seasonality.",
      "Use Refresh Forecast after importing new orders or changing demand data.",
    ],
  }
