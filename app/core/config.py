from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
  model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

  MONGODB_URL: str
  MONGODB_DB: str = "nexuscart"
  OPENAI_API_KEY: str | None = None
  CUSTOMER_AGENT_MODEL: str = "gpt-4o-mini"
  CUSTOMER_AGENT_EMBEDDING_MODEL: str = "text-embedding-3-small"
  CHROMA_PERSIST_DIR: str = "app/agents/customer_agent/vectorstore/chroma"
  CUSTOMER_AGENT_TOP_K: int = 5
  ANALYST_AGENT_MODEL: str = "gpt-4o-mini"
  ANALYST_AGENT_EMBEDDING_MODEL: str = "text-embedding-3-small"
  ANALYST_CHROMA_PERSIST_DIR: str = "app/agents/analyst_agent/vectorstore/chroma"
  AZURE_LANGUAGE_KEY: str | None = None
  AZURE_LANGUAGE_ENDPOINT: str | None = None
  AZURE_LANGUAGE_API_VERSION: str = "2024-11-01"
  AZURE_STORAGE_CONNECTION_STRING: str | None = None
  AZURE_STORAGE_CONTAINER: str | None = None


settings = Settings()
