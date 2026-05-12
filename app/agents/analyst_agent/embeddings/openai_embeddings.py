from app.core.config import settings


def get_embeddings():
  if not settings.OPENAI_API_KEY:
    raise RuntimeError("OPENAI_API_KEY is not configured.")

  from langchain_openai import OpenAIEmbeddings

  return OpenAIEmbeddings(
    model=settings.ANALYST_AGENT_EMBEDDING_MODEL,
    api_key=settings.OPENAI_API_KEY,
  )

