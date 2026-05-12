import asyncio
import os

from langchain_core.documents import Document

from app.agents.analyst_agent.embeddings.openai_embeddings import get_embeddings
from app.core.config import settings


COLLECTION_NAME = "intellicart_analytics_knowledge"


def _get_store():
  from langchain_chroma import Chroma

  os.makedirs(settings.ANALYST_CHROMA_PERSIST_DIR, exist_ok=True)
  return Chroma(
    collection_name=COLLECTION_NAME,
    embedding_function=get_embeddings(),
    persist_directory=settings.ANALYST_CHROMA_PERSIST_DIR,
  )


async def refresh_vectorstore(documents: list[Document]) -> int:
  def _refresh() -> int:
    texts = [doc.page_content for doc in documents]
    metadatas = [doc.metadata for doc in documents]
    ids = [
      f"{doc.metadata.get('source', 'analytics')}:{idx}:{doc.metadata.get('title', '')}"
      for idx, doc in enumerate(documents)
    ]
    embeddings = get_embeddings().embed_documents(texts) if texts else []

    import chromadb

    os.makedirs(settings.ANALYST_CHROMA_PERSIST_DIR, exist_ok=True)
    client = chromadb.PersistentClient(path=settings.ANALYST_CHROMA_PERSIST_DIR)
    try:
      client.delete_collection(COLLECTION_NAME)
    except Exception:
      pass

    if documents:
      collection = client.get_or_create_collection(COLLECTION_NAME)
      collection.add(ids=ids, documents=texts, metadatas=metadatas, embeddings=embeddings)
    return len(documents)

  return await asyncio.to_thread(_refresh)


async def similarity_search(query: str, top_k: int) -> list[tuple[Document, float]]:
  def _search() -> list[tuple[Document, float]]:
    store = _get_store()
    return store.similarity_search_with_relevance_scores(query, k=top_k)

  return await asyncio.to_thread(_search)

