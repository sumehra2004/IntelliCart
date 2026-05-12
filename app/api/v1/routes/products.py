import re
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.auth import require_admin
from app.core.errors import not_found
from app.db.mongo import get_db
from app.models.product import ProductCreate, ProductOut, ProductUpdate
from app.services.azure_blob_storage import AzureBlobStorageService


router = APIRouter()


@router.get("")
async def list_products(category: Optional[str] = Query(default=None, min_length=1)):
  db = get_db()
  q = {}
  if category:
    normalized_category = category.strip()
    print(f"Filtering products by category: {normalized_category}")
    # Exact category match with case-insensitive comparison.
    q["category"] = {"$regex": f"^{re.escape(normalized_category)}$", "$options": "i"}
  cursor = db.products.find(q).sort("_id", 1)
  docs = await cursor.to_list(length=500)
  return [ProductOut.model_validate(d).model_dump(by_alias=False) for d in docs]


@router.get("/{product_id}")
async def get_product(product_id: str):
  db = get_db()
  doc = await db.products.find_one({"_id": product_id})
  if not doc:
    not_found("Product not found")
  return ProductOut.model_validate(doc).model_dump(by_alias=False)


@router.post("")
async def create_product(payload: ProductCreate, _admin=Depends(require_admin)):
  db = get_db()
  # Placeholder: accept client-provided IDs in production? no.
  # Here we'll generate deterministic UUIDs.
  import uuid

  payload_dict = payload.model_dump()
  payload_dict["category"] = payload_dict["category"].strip()
  payload_dict["image"] = str(payload_dict["image"])
  doc = {"_id": str(uuid.uuid4()), **payload_dict}
  await db.products.insert_one(doc)
  return ProductOut.model_validate(doc).model_dump(by_alias=False)


@router.patch("/{product_id}")
async def update_product(product_id: str, payload: ProductUpdate, _admin=Depends(require_admin)):
  db = get_db()
  updates = payload.model_dump(exclude_unset=True)
  if "category" in updates:
    updates["category"] = updates["category"].strip()
  if "image" in updates:
    updates["image"] = str(updates["image"])
  if not updates:
    doc = await db.products.find_one({"_id": product_id})
  else:
    res = await db.products.update_one({"_id": product_id}, {"$set": updates})
    if res.matched_count == 0:
      not_found("Product not found")
    doc = await db.products.find_one({"_id": product_id})
  return ProductOut.model_validate(doc).model_dump(by_alias=False)


@router.delete("/{product_id}")
async def delete_product(product_id: str, _admin=Depends(require_admin)):
  db = get_db()
  doc = await db.products.find_one({"_id": product_id})
  if not doc:
    not_found("Product not found")
  res = await db.products.delete_one({"_id": product_id})
  if res.deleted_count == 0:
    not_found("Product not found")
  image_blob_id = doc.get("image_blob_id")
  if image_blob_id:
    AzureBlobStorageService().delete_product_image(image_blob_id)
  return {"ok": True}
