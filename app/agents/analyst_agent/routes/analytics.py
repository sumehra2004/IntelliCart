from fastapi import APIRouter, Depends, HTTPException, status

from app.agents.analyst_agent.schemas import (
  AnalyticsChatRequest,
  AnalyticsChatResponse,
  InsightsRequest,
  InsightsResponse,
  TrendAnalysisRequest,
  TrendAnalysisResponse,
)
from app.agents.analyst_agent.services.agent import analyst_agent_service
from app.agents.analyst_agent.utils.logging import logger
from app.core.auth import require_admin
from app.db.mongo import get_db


router = APIRouter()


@router.post("/analytics-chat", response_model=AnalyticsChatResponse)
async def analytics_chat(payload: AnalyticsChatRequest, _admin=Depends(require_admin)):
  try:
    return await analyst_agent_service.chat(
      db=get_db(),
      message=payload.message,
      session_id=payload.session_id,
      top_k=payload.top_k,
    )
  except HTTPException:
    raise
  except Exception as exc:
    logger.exception("AI data analyst chat failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="AI Data Analyst is unavailable right now.") from exc


@router.post("/insights", response_model=InsightsResponse)
async def insights(payload: InsightsRequest, _admin=Depends(require_admin)):
  try:
    return await analyst_agent_service.insights(db=get_db(), focus=payload.focus, top_k=payload.top_k)
  except HTTPException:
    raise
  except Exception as exc:
    logger.exception("AI data analyst insights failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="AI insights are unavailable right now.") from exc


@router.post("/trend-analysis", response_model=TrendAnalysisResponse)
async def trend_analysis(payload: TrendAnalysisRequest, _admin=Depends(require_admin)):
  try:
    return await analyst_agent_service.trend_analysis(
      db=get_db(),
      question=payload.question,
      horizon_days=payload.horizon_days,
      top_k=payload.top_k,
    )
  except HTTPException:
    raise
  except Exception as exc:
    logger.exception("AI data analyst trend analysis failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Trend analysis is unavailable right now.") from exc

