from pydantic import BaseModel, Field

from app.models.common import MongoModel


class ReviewCreate(MongoModel):
  order_id: str = Field(min_length=1, max_length=120)
  product_id: str = Field(min_length=1, max_length=120)
  product_name: str | None = Field(default=None, max_length=180)
  rating: int = Field(ge=1, le=5)
  review_text: str = Field(min_length=3, max_length=5000)


class SentimentScores(BaseModel):
  positive: float = Field(ge=0, le=1)
  neutral: float = Field(ge=0, le=1)
  negative: float = Field(ge=0, le=1)


class ReviewSentimentResponse(BaseModel):
  review_id: str
  sentiment: str
  confidence_scores: SentimentScores


class ReviewCreateResponse(ReviewSentimentResponse):
  order_id: str
  product_id: str
  rating: int
