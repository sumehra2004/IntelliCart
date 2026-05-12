from datetime import datetime

from pydantic import Field

from app.models.cart import CartItem
from app.models.common import MongoIdMixin, MongoModel


class OrderCreate(MongoModel):
  """Client sends cart snapshot; server computes totals."""

  items: list[CartItem] = Field(min_length=1)


class OrderLine(MongoModel):
  product_id: str
  name: str
  image: str
  quantity: int
  unit_price: int
  line_total: int


class OrderSummary(MongoModel):
  subtotal: int
  shipping: int
  tax_gst_18_percent: int
  total: int


class OrderOut(MongoIdMixin):
  user_id: str
  status: str
  created_at: datetime
  currency: str = "INR"
  items: list[CartItem]
  lines: list[OrderLine]
  summary: OrderSummary


class OrderResponse(MongoModel):
  order_id: str
  items: list[CartItem]
  total_amount: int
  status: str
  timestamp: datetime

