from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class MongoModel(BaseModel):
  model_config = ConfigDict(populate_by_name=True, extra="forbid")


class MongoIdMixin(MongoModel):
  id: str = Field(alias="_id")


def mongo_sanitize(doc: dict[str, Any]) -> dict[str, Any]:
  """Ensure `_id` becomes string for API responses."""
  if "_id" in doc and not isinstance(doc["_id"], str):
    doc["_id"] = str(doc["_id"])
  return doc

