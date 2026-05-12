from typing import Optional

from pydantic import Field, HttpUrl

from app.models.common import MongoIdMixin, MongoModel


class ProductBase(MongoModel):
  name: str = Field(min_length=2, max_length=140)
  category: str = Field(min_length=2, max_length=60)
  price: int = Field(ge=0)
  rating: float = Field(ge=0, le=5)
  image: HttpUrl
  description: str = Field(min_length=5, max_length=600)
  stock: int = Field(default=0, ge=0)
  brand: Optional[str] = Field(default=None, max_length=80)
  discount: int = Field(default=0, ge=0, le=100)
  image_blob_id: Optional[str] = Field(default=None, max_length=300)


class ProductCreate(ProductBase):
  pass


class ProductUpdate(MongoModel):
  name: Optional[str] = Field(default=None, min_length=2, max_length=140)
  category: Optional[str] = Field(default=None, min_length=2, max_length=60)
  price: Optional[int] = Field(default=None, ge=0)
  rating: Optional[float] = Field(default=None, ge=0, le=5)
  image: Optional[HttpUrl] = None
  description: Optional[str] = Field(default=None, min_length=5, max_length=600)
  stock: Optional[int] = Field(default=None, ge=0)
  brand: Optional[str] = Field(default=None, max_length=80)
  discount: Optional[int] = Field(default=None, ge=0, le=100)
  image_blob_id: Optional[str] = Field(default=None, max_length=300)


class ProductOut(MongoIdMixin, ProductBase):
  pass
