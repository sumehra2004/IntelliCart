import re

from langchain_core.prompts import ChatPromptTemplate
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.agents.analyst_agent.prompts.analytics import INSIGHTS_PROMPT, SYSTEM_PROMPT, TREND_PROMPT
from app.agents.analyst_agent.schemas import AnalyticsChatResponse, InsightsResponse, TrendAnalysisResponse
from app.agents.analyst_agent.services.analytics_context import build_analytics_documents, build_analytics_snapshot
from app.agents.analyst_agent.services.memory import memory
from app.agents.analyst_agent.services.rag import format_context, retrieve_context, to_source
from app.agents.analyst_agent.utils.logging import logger
from app.agents.analyst_agent.vectorstore.chroma_store import refresh_vectorstore
from app.core.config import settings


def _get_llm():
  if not settings.OPENAI_API_KEY:
    raise RuntimeError("OPENAI_API_KEY is not configured.")

  from langchain_openai import ChatOpenAI

  return ChatOpenAI(
    model=settings.ANALYST_AGENT_MODEL,
    temperature=0.2,
    api_key=settings.OPENAI_API_KEY,
  )


def _split_insights(text: str) -> tuple[str, list[str]]:
  lines = [line.strip(" -\t") for line in text.splitlines() if line.strip()]
  if not lines:
    return text.strip(), []
  summary = lines[0]
  insights = [re.sub(r"^\d+[\).\s]+", "", line).strip() for line in lines[1:]]
  return summary, insights[:8] or [text.strip()]


def _contains(query: str, *terms: str) -> bool:
  lowered = query.lower()
  return any(term in lowered for term in terms)


def _format_money(value) -> str:
  try:
    return f"Rs. {float(value):,.0f}"
  except (TypeError, ValueError):
    return "Rs. 0"


def _fallback_answer(snapshot: dict, question: str) -> str:
  summary = snapshot.get("summary") or {}
  forecast = snapshot.get("forecast") or {}
  anomaly = snapshot.get("anomaly_detection") or {}
  forecast_summary = forecast.get("summary") or {}
  anomaly_summary = anomaly.get("summary") or {}

  if _contains(question, "trend", "trending", "top product", "popular", "selling"):
    products = snapshot.get("top_products") or []
    if not products:
      return "I do not have enough order history yet to identify trending products."
    lines = ["Trending products from current order history:"]
    for item in products[:5]:
      lines.append(f"- {item['name']}: {item['units_sold']} units sold, {_format_money(item['revenue'])} revenue, stock {item['stock']}")
    return "\n".join(lines)

  if _contains(question, "category", "categories", "highest revenue"):
    categories = snapshot.get("category_revenue") or []
    if not categories:
      return "No category revenue data is available yet."
    lines = ["Highest revenue categories:"]
    for item in categories[:5]:
      lines.append(f"- {item['category']}: {_format_money(item['revenue'])}")
    return "\n".join(lines)

  if _contains(question, "forecast", "expected", "next month", "next 30", "sales next"):
    return "\n".join(
      [
        "Demand forecast summary:",
        f"- Expected units next 30 days: {forecast_summary.get('predicted_units_30_days', 'Not available')}",
        f"- Expected revenue next 30 days: {_format_money(forecast_summary.get('predicted_revenue_30_days'))}",
        f"- Top forecast category: {forecast_summary.get('top_category', 'Not available')}",
        f"- Top forecast product: {forecast_summary.get('top_product', 'Not available')}",
      ]
    )

  if _contains(question, "suspicious", "anomaly", "fraud", "risk"):
    suspicious = anomaly.get("suspicious_orders") or []
    lines = [
      "Anomaly detection summary:",
      f"- Suspicious orders: {anomaly_summary.get('suspicious_orders', 'Not available')}",
      f"- High risk transactions: {anomaly_summary.get('high_risk_transactions', 'Not available')}",
      f"- Average anomaly score: {anomaly_summary.get('average_anomaly_score', 'Not available')}",
    ]
    for item in suspicious[:5]:
      lines.append(f"- Order {item.get('order_id')}: {_format_money(item.get('total_amount'))}, risk {item.get('anomaly_score')}, {item.get('risk_level')} risk")
    return "\n".join(lines)

  if _contains(question, "stock", "inventory", "increase"):
    low_stock = snapshot.get("low_stock") or []
    top_products = snapshot.get("top_products") or []
    stock_candidates = [item for item in top_products if int(item.get("stock") or 0) <= 20]
    if not low_stock and not stock_candidates:
      return "No urgent stock increase signal is visible from current low-stock and sales data."
    lines = ["Products to review for stock increase:"]
    for item in (stock_candidates[:5] or low_stock[:5]):
      sold = item.get("units_sold")
      sold_text = f", {sold} units sold" if sold is not None else ""
      lines.append(f"- {item['name']}: stock {item['stock']}{sold_text}")
    return "\n".join(lines)

  return "\n".join(
    [
      "Current ecommerce analytics summary:",
      f"- Revenue: {_format_money(summary.get('total_revenue'))}",
      f"- Orders: {summary.get('total_orders', 0)}",
      f"- Products: {summary.get('total_products', 0)}",
      f"- Average order value: {_format_money(summary.get('average_order_value'))}",
    ]
  )


def _fallback_insights(snapshot: dict) -> tuple[str, list[str]]:
  summary = snapshot.get("summary") or {}
  top_products = snapshot.get("top_products") or []
  categories = snapshot.get("category_revenue") or []
  anomaly = snapshot.get("anomaly_detection") or {}
  forecast = snapshot.get("forecast") or {}

  headline = f"Revenue is {_format_money(summary.get('total_revenue'))} across {summary.get('total_orders', 0)} orders."
  insights = []
  if top_products:
    insights.append(f"Top product: {top_products[0]['name']} with {top_products[0]['units_sold']} units sold.")
  if categories:
    insights.append(f"Highest revenue category: {categories[0]['category']} at {_format_money(categories[0]['revenue'])}.")
  forecast_summary = forecast.get("summary") or {}
  if forecast_summary:
    insights.append(f"Next 30 day forecast: {forecast_summary.get('predicted_units_30_days', 'Not available')} units and {_format_money(forecast_summary.get('predicted_revenue_30_days'))} revenue.")
  anomaly_summary = anomaly.get("summary") or {}
  if anomaly_summary:
    insights.append(f"Suspicious orders flagged: {anomaly_summary.get('suspicious_orders', 'Not available')}.")
  if not insights:
    insights.append("Add more order history to unlock stronger product, category, forecast, and anomaly insights.")
  return headline, insights


class AnalystAgentService:
  async def refresh_embeddings(self, db: AsyncIOMotorDatabase) -> tuple[int, list]:
    snapshot = await build_analytics_snapshot(db)
    documents = build_analytics_documents(snapshot)
    try:
      indexed = await refresh_vectorstore(documents)
    except Exception:
      logger.exception("Analyst vectorstore refresh failed; continuing with live analytics documents")
      indexed = 0
    return indexed, documents

  async def _fresh_context(self, db: AsyncIOMotorDatabase, query: str, top_k: int):
    snapshot = await build_analytics_snapshot(db)
    documents = build_analytics_documents(snapshot)
    try:
      await refresh_vectorstore(documents)
    except Exception:
      logger.exception("Analyst vectorstore refresh failed; using direct analytics context")
      fallback_docs = documents[:top_k]
      return snapshot, fallback_docs, [to_source(doc, score=1.0) for doc in fallback_docs]

    semantic_docs, semantic_sources = await retrieve_context(query, top_k=top_k)
    if semantic_docs:
      return snapshot, semantic_docs, semantic_sources
    fallback_docs = documents[:top_k]
    return snapshot, fallback_docs, [to_source(doc, score=1.0) for doc in fallback_docs]

  async def chat(self, db: AsyncIOMotorDatabase, message: str, session_id: str, top_k: int) -> AnalyticsChatResponse:
    snapshot, documents, sources = await self._fresh_context(db, message, top_k)
    context = format_context(documents)
    history = memory.render(session_id)

    memory.add_user_message(session_id, message)
    try:
      prompt = ChatPromptTemplate.from_messages([("system", SYSTEM_PROMPT)])
      chain = prompt | _get_llm()
      result = await chain.ainvoke({"history": history, "context": context, "question": message})
      answer = getattr(result, "content", str(result))
    except Exception:
      logger.exception("Analyst LLM call failed; returning deterministic analytics answer")
      answer = _fallback_answer(snapshot, message)
    memory.add_assistant_message(session_id, answer)

    return AnalyticsChatResponse(answer=answer, session_id=session_id, sources=sources)

  async def insights(self, db: AsyncIOMotorDatabase, focus: str | None, top_k: int) -> InsightsResponse:
    query = focus or "executive ecommerce business insights revenue product demand inventory anomalies forecast"
    snapshot, documents, sources = await self._fresh_context(db, query, top_k)
    context = format_context(documents)

    try:
      prompt = ChatPromptTemplate.from_messages([("system", INSIGHTS_PROMPT)])
      chain = prompt | _get_llm()
      result = await chain.ainvoke({"focus": focus or "Overall ecommerce performance", "context": context})
      text = getattr(result, "content", str(result))
      summary, insights = _split_insights(text)
    except Exception:
      logger.exception("Analyst insights LLM call failed; returning deterministic insights")
      summary, insights = _fallback_insights(snapshot)
    return InsightsResponse(summary=summary, insights=insights, sources=sources)

  async def trend_analysis(self, db: AsyncIOMotorDatabase, question: str | None, horizon_days: int, top_k: int) -> TrendAnalysisResponse:
    query = question or f"trend analysis next {horizon_days} days sales revenue demand anomaly inventory"
    snapshot, documents, sources = await self._fresh_context(db, query, top_k)
    context = format_context(documents)

    try:
      prompt = ChatPromptTemplate.from_messages([("system", TREND_PROMPT)])
      chain = prompt | _get_llm()
      result = await chain.ainvoke({"horizon_days": horizon_days, "question": query, "context": context})
      analysis = getattr(result, "content", str(result))
    except Exception:
      logger.exception("Analyst trend LLM call failed; returning deterministic trend analysis")
      analysis = _fallback_answer(snapshot, query)
    return TrendAnalysisResponse(analysis=analysis, sources=sources)


analyst_agent_service = AnalystAgentService()
