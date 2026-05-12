from pydantic import BaseModel, Field


class AnalyticsSource(BaseModel):
  source: str
  title: str
  content: str
  score: float | None = None


class AnalyticsChatRequest(BaseModel):
  message: str = Field(min_length=1, max_length=1800)
  session_id: str = Field(default="admin-default", min_length=1, max_length=120)
  top_k: int = Field(default=6, ge=1, le=12)


class AnalyticsChatResponse(BaseModel):
  answer: str
  session_id: str
  sources: list[AnalyticsSource] = []


class InsightsRequest(BaseModel):
  focus: str | None = Field(default=None, max_length=300)
  top_k: int = Field(default=7, ge=1, le=12)


class InsightsResponse(BaseModel):
  summary: str
  insights: list[str]
  sources: list[AnalyticsSource] = []


class TrendAnalysisRequest(BaseModel):
  question: str | None = Field(default=None, max_length=800)
  horizon_days: int = Field(default=30, ge=7, le=90)
  top_k: int = Field(default=7, ge=1, le=12)


class TrendAnalysisResponse(BaseModel):
  analysis: str
  sources: list[AnalyticsSource] = []

