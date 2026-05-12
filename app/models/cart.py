from pydantic import AliasChoices, Field

from app.models.common import MongoModel


class CartItem(MongoModel):
  # Accept both `product_id` and legacy `id` from clients.
  product_id: str = Field(min_length=1, validation_alias=AliasChoices("product_id", "id"))
  quantity: int = Field(ge=1, le=99)


class CartUpdate(MongoModel):
  items: list[CartItem]


class CartOut(MongoModel):
  user_id: str
  items: list[CartItem]

