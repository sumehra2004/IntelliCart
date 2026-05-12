from __future__ import annotations

import pickle
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import HTTPException, status


MODEL_DIR = Path("app/ml_models")
MODEL_PATH = MODEL_DIR / "isolation_forest_orders.pkl"
FEATURE_COLUMNS = [
  "total_amount",
  "quantity",
  "hour_of_day",
  "day_of_week",
  "payment_status_code",
  "order_status_code",
]

ORDER_STATUS_CODES = {
  "Pending": 0,
  "Processing": 1,
  "Shipped": 2,
  "Delivered": 3,
  "Cancelled": 4,
}

PAYMENT_STATUS_CODES = {
  "Pending": 0,
  "Paid": 1,
  "Failed": 2,
  "Refunded": 3,
  "Cash on Delivery": 4,
  "UPI": 5,
  "Card": 6,
}


def _load_ml_dependencies():
  try:
    import pandas as pd
    from sklearn.ensemble import IsolationForest
    from sklearn.preprocessing import StandardScaler
  except ModuleNotFoundError as exc:
    raise HTTPException(
      status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
      detail="scikit-learn and pandas are required for anomaly detection. Install requirements in the active Python environment.",
    ) from exc
  return pd, IsolationForest, StandardScaler


def _as_datetime(value: Any) -> datetime | None:
  if isinstance(value, datetime):
    if value.tzinfo is None:
      return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)
  return None


def _payment_status(order: dict[str, Any]) -> str:
  explicit = order.get("payment_status")
  if explicit:
    return str(explicit)
  method = (order.get("payment_method") or {}).get("method")
  return str(method or "Paid")


def _order_status(order: dict[str, Any]) -> str:
  return str(order.get("order_status") or order.get("status") or "Processing")


def _quantity(order: dict[str, Any]) -> int:
  return sum(int(item.get("quantity") or 0) for item in order.get("items") or [])


def _order_to_record(order: dict[str, Any]) -> dict[str, Any] | None:
  timestamp = _as_datetime(order.get("timestamp"))
  if timestamp is None:
    return None

  order_status = _order_status(order)
  payment_status = _payment_status(order)
  return {
    "order_id": str(order.get("_id")),
    "user_email": order.get("user_email") or order.get("user_id") or "unknown",
    "total_amount": float(order.get("total_amount") or 0),
    "quantity": int(_quantity(order)),
    "timestamp": timestamp,
    "hour_of_day": int(timestamp.hour),
    "day_of_week": int(timestamp.weekday()),
    "payment_status": payment_status,
    "order_status": order_status,
    "payment_status_code": PAYMENT_STATUS_CODES.get(payment_status, 9),
    "order_status_code": ORDER_STATUS_CODES.get(order_status, 9),
  }


async def _load_order_records(db) -> list[dict[str, Any]]:
  docs = await db.orders.find({}).sort("timestamp", 1).to_list(length=10000)
  records = []
  for doc in docs:
    record = _order_to_record(doc)
    if record and record["quantity"] > 0:
      records.append(record)
  return records


def _train_from_records(records: list[dict[str, Any]]) -> dict[str, Any]:
  pd, IsolationForest, StandardScaler = _load_ml_dependencies()
  if len(records) < 20:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="At least 20 valid orders are required to train anomaly detection.",
    )

  frame = pd.DataFrame(records)
  features = frame[FEATURE_COLUMNS].fillna(0)
  scaler = StandardScaler()
  scaled_features = scaler.fit_transform(features)

  model = IsolationForest(
    n_estimators=180,
    contamination="auto",
    random_state=42,
    bootstrap=False,
  )
  model.fit(scaled_features)

  MODEL_DIR.mkdir(parents=True, exist_ok=True)
  artifact = {
    "model": model,
    "scaler": scaler,
    "features": FEATURE_COLUMNS,
    "trained_at": datetime.now(timezone.utc),
    "training_rows": len(records),
  }
  with MODEL_PATH.open("wb") as handle:
    pickle.dump(artifact, handle)
  return artifact


def _load_or_train(records: list[dict[str, Any]]) -> dict[str, Any]:
  if MODEL_PATH.exists():
    with MODEL_PATH.open("rb") as handle:
      return pickle.load(handle)
  return _train_from_records(records)


def _score_records(records: list[dict[str, Any]], artifact: dict[str, Any]) -> list[dict[str, Any]]:
  pd, _, _ = _load_ml_dependencies()
  frame = pd.DataFrame(records)
  features = frame[artifact["features"]].fillna(0)
  scaled_features = artifact["scaler"].transform(features)
  predictions = artifact["model"].predict(scaled_features)
  raw_scores = artifact["model"].decision_function(scaled_features)

  scored = []
  for idx, record in enumerate(records):
    raw_score = float(raw_scores[idx])
    risk_score = round(max(0, min(100, (0.12 - raw_score) * 420)), 2)
    is_anomaly = int(predictions[idx]) == -1 or risk_score >= 70
    scored.append(
      {
        "order_id": record["order_id"],
        "user_email": record["user_email"],
        "total_amount": round(record["total_amount"], 2),
        "quantity": record["quantity"],
        "timestamp": record["timestamp"].isoformat(),
        "hour_of_day": record["hour_of_day"],
        "day_of_week": record["day_of_week"],
        "payment_status": record["payment_status"],
        "order_status": record["order_status"],
        "anomaly_score": risk_score,
        "model_score": round(raw_score, 5),
        "is_anomaly": is_anomaly,
        "risk_level": "High" if risk_score >= 75 else "Medium" if risk_score >= 45 else "Low",
      }
    )
  return sorted(scored, key=lambda item: item["anomaly_score"], reverse=True)


def _analytics(scored: list[dict[str, Any]], artifact: dict[str, Any]) -> dict[str, Any]:
  suspicious = [item for item in scored if item["is_anomaly"]]
  high_risk = [item for item in scored if item["risk_level"] == "High"]
  trends = defaultdict(lambda: {"date": "", "anomalies": 0, "orders": 0, "risk_total": 0.0})
  payment_counter = Counter()
  status_counter = Counter()

  for item in scored:
    day = item["timestamp"][:10]
    trends[day]["date"] = day
    trends[day]["orders"] += 1
    trends[day]["risk_total"] += item["anomaly_score"]
    if item["is_anomaly"]:
      trends[day]["anomalies"] += 1
    payment_counter[item["payment_status"]] += 1
    status_counter[item["order_status"]] += 1

  trend_rows = []
  for row in sorted(trends.values(), key=lambda value: value["date"])[-30:]:
    orders = row["orders"] or 1
    trend_rows.append(
      {
        "date": row["date"],
        "orders": row["orders"],
        "anomalies": row["anomalies"],
        "average_risk": round(row["risk_total"] / orders, 2),
      }
    )

  return {
    "generated_at": datetime.now(timezone.utc).isoformat(),
    "model_trained_at": artifact.get("trained_at").isoformat() if artifact.get("trained_at") else None,
    "training_rows": artifact.get("training_rows", 0),
    "summary": {
      "total_orders_scored": len(scored),
      "suspicious_orders": len(suspicious),
      "high_risk_transactions": len(high_risk),
      "average_anomaly_score": round(sum(item["anomaly_score"] for item in scored) / max(len(scored), 1), 2),
      "highest_risk_score": max((item["anomaly_score"] for item in scored), default=0),
    },
    "suspicious_orders": suspicious[:50],
    "high_risk_transactions": high_risk[:20],
    "anomaly_trends": trend_rows,
    "payment_status_distribution": [
      {"status": status, "count": count}
      for status, count in payment_counter.most_common()
    ],
    "order_status_distribution": [
      {"status": status, "count": count}
      for status, count in status_counter.most_common()
    ],
    "fraud_alerts": [
      "Review high-value orders with unusual quantity or off-hour activity.",
      "Verify payment details for high-risk transactions before fulfillment.",
      "Retrain after major campaigns or large order imports to keep the model current.",
    ],
  }


async def build_anomaly_detection(db, retrain: bool = False) -> dict[str, Any]:
  records = await _load_order_records(db)
  artifact = _train_from_records(records) if retrain else _load_or_train(records)
  scored = _score_records(records, artifact)
  return _analytics(scored, artifact)
