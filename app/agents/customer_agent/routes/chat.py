from fastapi import APIRouter, HTTPException, status

from app.agents.customer_agent.schemas import (
  ChatRequest,
  ChatResponse,
  RefreshEmbeddingsResponse,
  SearchContextRequest,
  SearchContextResponse,
)
from app.agents.customer_agent.services.agent import customer_agent_service
from app.agents.customer_agent.utils.logging import logger
from app.db.mongo import get_db


router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
  db = get_db()
  try:
    return await customer_agent_service.chat(
      db=db,
      message=payload.message,
      session_id=payload.session_id,
      user_email=str(payload.user_email) if payload.user_email else None,
    )
  except RuntimeError as exc:
    logger.exception("Customer agent configuration error")
    raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
  except Exception as exc:
    logger.exception("Customer agent chat failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Customer assistant failed to respond") from exc


@router.post("/search-context", response_model=SearchContextResponse)
async def search_context(payload: SearchContextRequest):
  db = get_db()
  try:
    matches = await customer_agent_service.search_context(
      db=db,
      query=payload.query,
      top_k=payload.top_k,
      user_email=str(payload.user_email) if payload.user_email else None,
    )
    return SearchContextResponse(matches=matches)
  except RuntimeError as exc:
    logger.exception("Customer agent search configuration error")
    raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
  except Exception as exc:
    logger.exception("Customer agent context search failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Context search failed") from exc


@router.post("/refresh-embeddings", response_model=RefreshEmbeddingsResponse)
async def refresh_embeddings():
  db = get_db()
  try:
    count = await customer_agent_service.refresh_embeddings(db)
    return RefreshEmbeddingsResponse(ok=True, documents_indexed=count)
  except RuntimeError as exc:
    logger.exception("Customer agent refresh configuration error")
    raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
  except Exception as exc:
    logger.exception("Customer agent embedding refresh failed")
    raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Embedding refresh failed") from exc
