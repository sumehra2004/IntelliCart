from langchain_core.documents import Document

from app.agents.customer_agent.schemas import SourceSnippet
from app.agents.customer_agent.utils.logging import logger
from app.agents.customer_agent.vectorstore.chroma_store import similarity_search


def format_context(documents: list[Document]) -> str:
  if not documents:
    return "No relevant indexed context was found."
  blocks = []
  for idx, doc in enumerate(documents, start=1):
    title = doc.metadata.get("title") or "Untitled"
    source = doc.metadata.get("source") or "knowledge_base"
    blocks.append(f"[{idx}] {title} ({source})\n{doc.page_content}")
  return "\n\n".join(blocks)


def to_source_snippet(doc: Document, score: float | None = None) -> SourceSnippet:
  return SourceSnippet(
    source=str(doc.metadata.get("source") or "knowledge_base"),
    title=str(doc.metadata.get("title") or "Untitled"),
    content=doc.page_content[:700],
    score=score,
  )


async def retrieve_context(query: str, top_k: int) -> tuple[list[Document], list[SourceSnippet]]:
  try:
    matches = await similarity_search(query, top_k=top_k)
  except Exception:
    logger.exception("Semantic context retrieval failed")
    return [], []
  documents = [doc for doc, _score in matches]
  sources = [to_source_snippet(doc, score) for doc, score in matches]
  return documents, sources
