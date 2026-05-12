from datetime import datetime
from typing import Any

from langchain_core.documents import Document
from motor.motor_asyncio import AsyncIOMotorDatabase


DEFAULT_POLICIES = [
  {
    "type": "refund_policy",
    "title": "Refund policy",
    "content": "Customers can request a refund for eligible orders after support review. Items should be unused, returned with original packaging when applicable, and include order details.",
  },
  {
    "type": "shipping_policy",
    "title": "Shipping policy",
    "content": "Shipping timelines depend on product availability, customer location, and courier capacity. Customers can track order progress from the Track My Orders page.",
  },
  {
    "type": "delivery_information",
    "title": "Delivery information",
    "content": "Most orders begin in Processing status. Delivery updates appear in order tracking as Placed, Processing, Shipping, and Delivered.",
  },
  {
    "type": "customer_support",
    "title": "Customer support",
    "content": "For order, refund, delivery, payment, or product questions, customers can use the IntelliCart AI assistant or contact the support team with their order ID and registered email.",
  },
  {
    "type": "faq",
    "title": "Frequently asked questions",
    "content": "Customers can ask about product recommendations, stock, prices, categories, checkout, order status, refunds, shipping, and delivery.",
  },
]


def _clean(value: Any) -> str:
  if value is None:
    return ""
  if isinstance(value, datetime):
    return value.isoformat()
  return str(value).strip()


def _document(page_content: str, **metadata: Any) -> Document:
  return Document(page_content=page_content, metadata={k: _clean(v) for k, v in metadata.items()})


async def build_knowledge_documents(db: AsyncIOMotorDatabase) -> list[Document]:
  docs: list[Document] = []

  products = await db.products.find({}).sort("_id", 1).to_list(length=1000)
  for product in products:
    product_id = _clean(product.get("_id"))
    name = _clean(product.get("name"))
    category = _clean(product.get("category"))
    brand = _clean(product.get("brand")) or "Unbranded"
    stock = _clean(product.get("stock"))
    price = _clean(product.get("price"))
    rating = _clean(product.get("rating"))
    discount = _clean(product.get("discount"))
    description = _clean(product.get("description"))
    content = (
      f"Product: {name}\n"
      f"Category: {category}\n"
      f"Brand: {brand}\n"
      f"Price: {price}\n"
      f"Rating: {rating}\n"
      f"Stock: {stock}\n"
      f"Discount: {discount}%\n"
      f"Description: {description}"
    )
    docs.append(_document(content, source="product", title=name, product_id=product_id, category=category))

  faqs = await db.faqs.find({}).to_list(length=500)
  for faq in faqs:
    question = _clean(faq.get("question") or faq.get("title"))
    answer = _clean(faq.get("answer") or faq.get("content"))
    docs.append(_document(f"FAQ: {question}\nAnswer: {answer}", source="faq", title=question))

  support_docs = await db.support_knowledge.find({}).to_list(length=500)
  for item in support_docs:
    title = _clean(item.get("title") or item.get("topic") or "Support knowledge")
    content = _clean(item.get("content") or item.get("body") or item.get("description"))
    docs.append(_document(f"{title}\n{content}", source="support_knowledge", title=title))

  policies = await db.policies.find({}).to_list(length=100)
  if not policies:
    policies = DEFAULT_POLICIES
  for policy in policies:
    title = _clean(policy.get("title") or policy.get("type") or "Policy")
    content = _clean(policy.get("content") or policy.get("body") or policy.get("description"))
    policy_type = _clean(policy.get("type") or "policy")
    docs.append(_document(f"{title}\n{content}", source=policy_type, title=title))

  return docs


async def build_order_documents(db: AsyncIOMotorDatabase, user_email: str | None) -> list[Document]:
  if not user_email:
    return []
  normalized_email = user_email.strip().lower()
  orders = await db.orders.find({"user_email": normalized_email}).sort("timestamp", -1).to_list(length=25)
  docs: list[Document] = []
  for order in orders:
    order_id = _clean(order.get("_id"))
    items = ", ".join(
      f"{_clean(item.get('name'))} x{_clean(item.get('quantity'))}"
      for item in order.get("items", [])
    )
    content = (
      f"Order ID: {order_id}\n"
      f"Customer email: {normalized_email}\n"
      f"Status: {_clean(order.get('status') or 'Processing')}\n"
      f"Placed at: {_clean(order.get('timestamp'))}\n"
      f"Total amount: {_clean(order.get('total_amount'))}\n"
      f"Items: {items or 'No item details available'}"
    )
    docs.append(_document(content, source="order", title=f"Order {order_id}", order_id=order_id))
  return docs
