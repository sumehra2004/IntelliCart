import csv
import json
import logging
import shutil
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


logger = logging.getLogger(__name__)

EXPORT_ROOT = Path("exports")
RAW_EXPORT_DIR = EXPORT_ROOT / "raw"
STAGED_EXPORT_DIR = EXPORT_ROOT / "staged"
CURATED_EXPORT_DIR = EXPORT_ROOT / "curated"

EXPORTABLE_COLLECTIONS = {"products", "orders", "reviews"}

DEFAULT_HEADERS: dict[str, list[str]] = {
  "products": [
    "_id",
    "name",
    "category",
    "price",
    "rating",
    "image",
    "description",
    "stock",
    "brand",
    "discount",
    "image_blob_id",
  ],
  "orders": [
    "_id",
    "user_email",
    "shipping_details.name",
    "shipping_details.email",
    "shipping_details.location",
    "payment_method.method",
    "payment_method.upi_id",
    "payment_method.card_number",
    "items",
    "total_amount",
    "status",
    "timestamp",
  ],
  "reviews": [
    "_id",
    "user_id",
    "user_email",
    "order_id",
    "product_id",
    "product_name",
    "review_text",
    "rating",
    "sentiment",
    "confidence_scores.positive",
    "confidence_scores.neutral",
    "confidence_scores.negative",
    "timestamp",
    "created_at",
    "provider",
  ],
}


class CsvExportError(Exception):
  """Raised when a MongoDB collection cannot be exported to CSV."""


def ensure_export_directories() -> None:
  for directory in (RAW_EXPORT_DIR, STAGED_EXPORT_DIR, CURATED_EXPORT_DIR):
    directory.mkdir(parents=True, exist_ok=True)


def _json_default(value: Any) -> str:
  if isinstance(value, ObjectId):
    return str(value)
  if isinstance(value, (datetime, date)):
    return value.isoformat()
  return str(value)


def _to_csv_value(value: Any) -> Any:
  if value is None:
    return ""
  if isinstance(value, ObjectId):
    return str(value)
  if isinstance(value, (datetime, date)):
    return value.isoformat()
  if isinstance(value, (dict, list, tuple)):
    return json.dumps(value, default=_json_default, ensure_ascii=False, sort_keys=True)
  return value


def _flatten_document(document: dict[str, Any], prefix: str = "") -> dict[str, Any]:
  row: dict[str, Any] = {}
  for key, value in document.items():
    field_name = f"{prefix}.{key}" if prefix else str(key)
    if isinstance(value, dict):
      row.update(_flatten_document(value, field_name))
    else:
      row[field_name] = _to_csv_value(value)
  return row


def _fieldnames(collection_name: str, rows: list[dict[str, Any]]) -> list[str]:
  fieldnames = list(DEFAULT_HEADERS.get(collection_name, []))
  seen = set(fieldnames)

  for row in rows:
    for field_name in row:
      if field_name not in seen:
        fieldnames.append(field_name)
        seen.add(field_name)

  return fieldnames


def _timestamped_filename(collection_name: str) -> str:
  timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%SZ")
  return f"{collection_name}_{timestamp}.csv"


async def export_collection_to_csv(db: AsyncIOMotorDatabase, collection_name: str) -> dict[str, Any]:
  if collection_name not in EXPORTABLE_COLLECTIONS:
    raise CsvExportError(f"Collection cannot be exported: {collection_name}")

  try:
    ensure_export_directories()

    rows: list[dict[str, Any]] = []
    cursor = db[collection_name].find({}).sort("_id", 1)
    async for document in cursor:
      rows.append(_flatten_document(document))

    file_path = RAW_EXPORT_DIR / _timestamped_filename(collection_name)
    fieldnames = _fieldnames(collection_name, rows)

    with file_path.open("w", encoding="utf-8", newline="") as csv_file:
      writer = csv.DictWriter(csv_file, fieldnames=fieldnames, extrasaction="ignore")
      writer.writeheader()
      writer.writerows(rows)

    latest_file_path = None
    if collection_name == "orders":
      latest_file_path = RAW_EXPORT_DIR / "orders.csv"
      shutil.copyfile(file_path, latest_file_path)

    logger.info(
      "MongoDB collection exported to CSV",
      extra={
        "collection": collection_name,
        "rows": len(rows),
        "file_path": str(file_path),
        "latest_file_path": str(latest_file_path) if latest_file_path else None,
      },
    )

    return {
      "collection": collection_name,
      "file_path": str(file_path),
      "filename": file_path.name,
      "latest_file_path": str(latest_file_path) if latest_file_path else None,
      "row_count": len(rows),
    }
  except CsvExportError:
    raise
  except Exception as exc:
    logger.exception("Failed to export MongoDB collection %s", collection_name)
    raise CsvExportError(f"Failed to export {collection_name}") from exc
