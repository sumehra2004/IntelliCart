from langchain_core.prompts import ChatPromptTemplate
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.agents.customer_agent.prompts.customer_support import SYSTEM_PROMPT
from app.agents.customer_agent.schemas import ChatResponse, SourceSnippet
from app.agents.customer_agent.services.knowledge_base import build_knowledge_documents, build_order_documents
from app.agents.customer_agent.services.memory import memory
from app.agents.customer_agent.services.priority_retrieval import (
  find_faq_answer,
  find_product_context,
  find_product_suggestions,
  find_support_knowledge,
  snippets_from_documents,
)
from app.agents.customer_agent.services.rag import format_context, retrieve_context, to_source_snippet
from app.agents.customer_agent.vectorstore.chroma_store import refresh_vectorstore
from app.core.config import settings


def _direct_support_answer(docs: list, session_id: str, message: str) -> ChatResponse | None:
  if not docs:
    return None

  best = docs[0]
  score = float(best.metadata.get("direct_score") or 0)
  if score < 0.55:
    return None

  lines = [line.strip() for line in best.page_content.splitlines() if line.strip()]
  if not lines:
    return None

  answer = lines[-1] if len(lines) > 1 else lines[0]
  memory.add_user_message(session_id, message)
  memory.add_assistant_message(session_id, answer)
  return ChatResponse(answer=answer, session_id=session_id, sources=snippets_from_documents([best]))


def _get_llm():
  if not settings.OPENAI_API_KEY:
    raise RuntimeError("OPENAI_API_KEY is not configured.")

  from langchain_openai import ChatOpenAI

  return ChatOpenAI(
    model=settings.CUSTOMER_AGENT_MODEL,
    temperature=0.3,
    api_key=settings.OPENAI_API_KEY,
  )


class CustomerAgentService:
  async def refresh_embeddings(self, db: AsyncIOMotorDatabase) -> int:
    documents = await build_knowledge_documents(db)
    return await refresh_vectorstore(documents)

  async def search_context(self, db: AsyncIOMotorDatabase, query: str, top_k: int, user_email: str | None) -> list[SourceSnippet]:
    faq_match = await find_faq_answer(db, query)
    faq_sources = [faq_match[1]] if faq_match else []

    support_docs = await find_support_knowledge(db, query, limit=top_k)
    support_sources = snippets_from_documents(support_docs)

    order_docs = await build_order_documents(db, user_email)
    order_matches = [
      to_source_snippet(doc, score=1.0)
      for doc in order_docs
      if query.lower() in doc.page_content.lower() or "order" in query.lower() or "track" in query.lower()
    ]

    product_docs = await find_product_context(db, query, limit=top_k)
    product_sources = snippets_from_documents(product_docs)

    _documents, semantic_sources = await retrieve_context(query, top_k=top_k)
    return [*faq_sources, *support_sources, *order_matches, *product_sources, *semantic_sources][:top_k]

  async def chat(self, db: AsyncIOMotorDatabase, message: str, session_id: str, user_email: str | None) -> ChatResponse:
    faq_match = await find_faq_answer(db, message)
    if faq_match:
      answer, source = faq_match
      memory.add_user_message(session_id, message)
      memory.add_assistant_message(session_id, answer)
      return ChatResponse(answer=answer, session_id=session_id, sources=[source])

    support_docs = await find_support_knowledge(db, message, limit=4)
    support_answer = _direct_support_answer(support_docs, session_id, message)
    if support_answer:
      return support_answer

    product_suggestions = await find_product_suggestions(db, message, limit=5)
    if product_suggestions:
      answer, product_docs = product_suggestions
      product_sources = snippets_from_documents(product_docs)
      memory.add_user_message(session_id, message)
      memory.add_assistant_message(session_id, answer)
      return ChatResponse(answer=answer, session_id=session_id, sources=product_sources)

    order_docs = await build_order_documents(db, user_email)
    product_docs = await find_product_context(db, message, limit=4)
    indexed_docs, semantic_sources = await retrieve_context(message, top_k=settings.CUSTOMER_AGENT_TOP_K)
    context_docs = [*support_docs, *order_docs, *product_docs, *indexed_docs]
    context = format_context(context_docs)
    history = memory.render(session_id)

    prompt = ChatPromptTemplate.from_messages([("system", SYSTEM_PROMPT)])
    chain = prompt | _get_llm()

    memory.add_user_message(session_id, message)
    result = await chain.ainvoke(
      {
        "history": history,
        "context": context,
        "question": message,
      }
    )
    answer = getattr(result, "content", str(result))
    memory.add_assistant_message(session_id, answer)

    order_sources = [to_source_snippet(doc, score=1.0) for doc in order_docs[:3]]
    support_sources = snippets_from_documents(support_docs)
    product_sources = snippets_from_documents(product_docs)
    return ChatResponse(answer=answer, session_id=session_id, sources=[*support_sources, *order_sources, *product_sources, *semantic_sources][:8])


customer_agent_service = CustomerAgentService()
