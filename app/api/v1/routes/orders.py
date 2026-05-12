from datetime import datetime, timezone

from fastapi import APIRouter, Query
from pydantic import BaseModel, EmailStr, Field

from app.core.errors import bad_request
from app.db.mongo import get_db


router = APIRouter()


class ShippingDetails(BaseModel):
  name: str = Field(min_length=1, max_length=120)
  email: EmailStr
  location: str = Field(min_length=3, max_length=500)


class PaymentMethod(BaseModel):
  method: str = Field(min_length=1)  # "UPI" | "Cash on Delivery" | "Card"
  upi_id: str | None = None
  card_number: str | None = None


class OrderItem(BaseModel):
  product_id: str = Field(min_length=1)
  name: str = Field(min_length=1)
  image: str | None = None
  image_url: str | None = None
  price: int = Field(ge=0)
  quantity: int = Field(ge=1, le=99)


class OrderCreateExpanded(BaseModel):
  user_email: EmailStr
  shipping_details: ShippingDetails
  payment_method: PaymentMethod
  items: list[OrderItem] = Field(min_length=1)
  total_amount: int = Field(ge=0)


@router.post("")
@router.post("/")
async def create_order(payload: OrderCreateExpanded):
  db = get_db()

  if not payload.items:
    bad_request("Cart is empty")

  normalized_user_email = str(payload.user_email).strip().lower()
  normalized_shipping_email = str(payload.shipping_details.email).strip().lower()

  normalized_items = []
  for i in payload.items:
    image_url = i.image_url or i.image or ""
    normalized_items.append(
      {
        "product_id": i.product_id,
        "name": i.name,
        "image_url": image_url,
        # keep legacy key for older UI paths that may still read "image"
        "image": image_url,
        "price": int(i.price),
        "quantity": int(i.quantity),
      }
    )

  order_doc = {
    "user_email": normalized_user_email,
    "shipping_details": {
      **payload.shipping_details.model_dump(),
      "email": normalized_shipping_email,
    },
    "payment_method": payload.payment_method.model_dump(),
    "items": normalized_items,
    "total_amount": int(payload.total_amount),
    "status": "Processing",
    "timestamp": datetime.now(timezone.utc),
  }
  res = await db.orders.insert_one(order_doc)
  return {"ok": True, "order_id": str(res.inserted_id), "status": order_doc["status"]}


@router.get("/me")
async def my_orders(email: EmailStr = Query(...)) -> list[dict]:
  db = get_db()
  normalized_email = str(email).strip().lower()
  print(f"Fetching orders for email: {normalized_email}")
  docs = await db.orders.find({"user_email": normalized_email}).sort("timestamp", -1).to_list(length=100)
  print(f"Found {len(docs)} orders")
  products = await db.products.find({}, {"name": 1}).to_list(length=1000)
  product_id_by_name = {
    str(product.get("name", "")).strip().lower(): str(product.get("_id", ""))
    for product in products
  }
  order_ids = [str(d.get("_id")) for d in docs]
  review_docs = await db.reviews.find(
    {"user_email": normalized_email, "order_id": {"$in": order_ids}},
    {"order_id": 1, "product_id": 1},
  ).to_list(length=500)
  reviewed_products = {
    (str(review.get("order_id")), str(review.get("product_id")))
    for review in review_docs
  }

  out: list[dict] = []
  for d in docs:
    order_id = str(d.get("_id"))
    raw_items = d.get("items") or []
    items = []
    for item in raw_items:
      image_url = item.get("image_url") or item.get("image") or ""
      item_name = str(item.get("name", ""))
      product_id = str(item.get("product_id") or product_id_by_name.get(item_name.strip().lower(), ""))
      items.append(
        {
          "product_id": product_id,
          "name": item_name,
          "price": int(item.get("price", 0)),
          "quantity": int(item.get("quantity", 1)),
          "image_url": image_url,
          "reviewed": (order_id, product_id) in reviewed_products,
        }
      )

    out.append(
      {
        "order_id": order_id,
        "user_email": d.get("user_email"),
        "items": items,
        "total_amount": int(d.get("total_amount", 0)),
        "status": str(d.get("status", "Processing")),
        "timestamp": d.get("timestamp"),
      }
    )
  return out
