import asyncio
import json
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import HTTPException, status

from app.core.config import settings


@dataclass(frozen=True)
class AzureSentimentResult:
  label: str
  confidence_scores: dict[str, float]


class AzureLanguageSentimentService:
  def __init__(self, endpoint: str | None = None, key: str | None = None, api_version: str | None = None):
    self.endpoint = (endpoint or settings.AZURE_LANGUAGE_ENDPOINT or "").rstrip("/")
    self.key = key or settings.AZURE_LANGUAGE_KEY
    self.api_version = api_version or settings.AZURE_LANGUAGE_API_VERSION

  async def analyze_review_sentiment(self, text: str) -> AzureSentimentResult:
    if not self.endpoint or not self.key:
      raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Azure AI Language credentials are not configured.",
      )

    response = await asyncio.to_thread(self._post_sentiment_request, text)
    return self._parse_sentiment_response(response)

  async def analyze_review_sentiment_safe(self, text: str) -> tuple[AzureSentimentResult, str]:
    try:
      return await self.analyze_review_sentiment(text), "azure-ai-language"
    except Exception:
      return self._fallback_sentiment(text), "local-fallback"

  def _fallback_sentiment(self, text: str) -> AzureSentimentResult:
    normalized = text.lower()
    positive_terms = {"amazing", "awesome", "best", "comfortable", "excellent", "good", "great", "happy", "love", "perfect", "quality"}
    negative_terms = {"bad", "broken", "damaged", "disappointed", "poor", "slow", "terrible", "unhappy", "worst"}
    positive_hits = sum(1 for term in positive_terms if term in normalized)
    negative_hits = sum(1 for term in negative_terms if term in normalized)

    if positive_hits > negative_hits:
      return AzureSentimentResult(label="positive", confidence_scores={"positive": 0.72, "neutral": 0.2, "negative": 0.08})
    if negative_hits > positive_hits:
      return AzureSentimentResult(label="negative", confidence_scores={"positive": 0.08, "neutral": 0.2, "negative": 0.72})
    return AzureSentimentResult(label="neutral", confidence_scores={"positive": 0.15, "neutral": 0.7, "negative": 0.15})

  def _post_sentiment_request(self, text: str) -> dict:
    url = f"{self.endpoint}/language/:analyze-text?api-version={self.api_version}"
    body = {
      "kind": "SentimentAnalysis",
      "analysisInput": {
        "documents": [
          {
            "id": "review-1",
            "language": "en",
            "text": text,
          }
        ]
      },
      "parameters": {
        "opinionMining": False,
      },
    }
    request = Request(
      url,
      data=json.dumps(body).encode("utf-8"),
      headers={
        "Content-Type": "application/json",
        "Ocp-Apim-Subscription-Key": self.key,
      },
      method="POST",
    )

    try:
      with urlopen(request, timeout=12) as response:
        return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
      detail = exc.read().decode("utf-8") or "Azure AI Language request failed."
      raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail) from exc
    except (URLError, TimeoutError) as exc:
      raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="Azure AI Language service is unavailable.",
      ) from exc

  def _parse_sentiment_response(self, payload: dict) -> AzureSentimentResult:
    results = payload.get("results") or {}
    errors = results.get("errors") or []
    if errors:
      raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=errors[0].get("message") or "Azure sentiment analysis failed.")

    documents = results.get("documents") or []
    if not documents:
      raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Azure sentiment analysis returned no document result.")

    document = documents[0]
    scores = document.get("confidenceScores") or {}
    confidence_scores = {
      "positive": round(float(scores.get("positive", 0)), 4),
      "neutral": round(float(scores.get("neutral", 0)), 4),
      "negative": round(float(scores.get("negative", 0)), 4),
    }
    label = str(document.get("sentiment") or "neutral").lower()
    if label not in {"positive", "negative", "neutral"}:
      label = max(confidence_scores, key=confidence_scores.get)
    return AzureSentimentResult(label=label, confidence_scores=confidence_scores)
