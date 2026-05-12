from pydantic import BaseModel, EmailStr, Field


class ChatRequest(BaseModel):
  message: str = Field(min_length=1, max_length=1500)
  session_id: str = Field(default="default", min_length=1, max_length=120)
  user_email: EmailStr | None = None


class SourceSnippet(BaseModel):
  source: str
  title: str
  content: str
  score: float | None = None


class ChatResponse(BaseModel):
  answer: str
  session_id: str
  sources: list[SourceSnippet] = []


class SearchContextRequest(BaseModel):
  query: str = Field(min_length=1, max_length=1000)
  top_k: int = Field(default=5, ge=1, le=12)
  user_email: EmailStr | None = None


class SearchContextResponse(BaseModel):
  matches: list[SourceSnippet]


class RefreshEmbeddingsResponse(BaseModel):
  ok: bool
  documents_indexed: int
