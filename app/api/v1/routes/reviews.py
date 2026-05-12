import uuid
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, status
from pymongo.errors import DuplicateKeyError

from app.core.auth import get_current_user
from app.core.errors import bad_request, not_found
from app.db.mongo import get_db
from app.models.review import ReviewCreate, ReviewCreateResponse
from app.models.user import UserInDB
from app.services.azure_language import AzureLanguageSentimentService


router = APIRouter()


def _order_query(order_id: str) -> dict:
  if ObjectId.is_valid(order_id):
    return {"_id": ObjectId(order_id)}
  return {"_id": order_id}


@router.post("", response_model=ReviewCreateResponse, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=ReviewCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_review(payload: ReviewCreate, current_user: UserInDB = Depends(get_current_user)):
  db = get_db()
  order = await db.orders.find_one(_order_query(payload.order_id))
  if not order:
    not_found("Order not found")

  user_email = str(current_user.email).strip().lower()
  if str(order.get("user_email", "")).strip().lower() != user_email:
    not_found("Order not found")

  if str(order.get("status", "")).strip().lower() != "delivered":
    bad_request("Reviews can only be submitted for delivered orders.")

  order_items = order.get("items") or []
  matching_item = next((item for item in order_items if str(item.get("product_id")) == payload.product_id), None)
  if matching_item is None and payload.product_name:
    requested_name = payload.product_name.strip().lower()
    matching_item = next((item for item in order_items if str(item.get("name", "")).strip().lower() == requested_name), None)
  if matching_item is None:
    bad_request("Product is not part of this order.")

  existing = await db.reviews.find_one(
    {
      "user_id": current_user.id,
      "order_id": payload.order_id,
      "product_id": payload.product_id,
    }
  )
  if existing:
    bad_request("You have already reviewed this product for this order.")

  service = AzureLanguageSentimentService()
  review_text = payload.review_text.strip()
  result, provider = await service.analyze_review_sentiment_safe(review_text)

  review_id = str(uuid.uuid4())
  doc = {
    "_id": review_id,
    "user_id": current_user.id,
    "user_email": user_email,
    "order_id": payload.order_id,
    "product_id": payload.product_id,
    "product_name": payload.product_name or matching_item.get("name"),
    "review_text": review_text,
    "rating": payload.rating,
    "sentiment": result.label,
    "confidence_scores": result.confidence_scores,
    "timestamp": datetime.now(timezone.utc),
    "created_at": datetime.now(timezone.utc),
    "provider": provider,
  }
  try:
    await db.reviews.insert_one(doc)
  except DuplicateKeyError:
    bad_request("You have already reviewed this product for this order.")

  return {
    "review_id": review_id,
    "order_id": payload.order_id,
    "product_id": payload.product_id,
    "rating": payload.rating,
    "sentiment": result.label,
    "confidence_scores": result.confidence_scores,
  }
