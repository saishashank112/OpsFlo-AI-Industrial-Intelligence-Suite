"""Centralized environment-based configuration for OpsFlo AI."""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "OpsFlo AI API"
    app_version: str = "0.1.0"
    environment: str = "development"
    log_level: str = "INFO"

    # CORS (comma-separated string in .env)
    cors_origins: str = "http://localhost:5173"

    # AI / LLM provider configuration
    gemini_api_key: str = Field(default="", repr=False)
    llm_provider: str = "gemini"
    llm_model: str = "gemini-2.5-flash"
    embedding_provider: str = "gemini"
    embedding_model: str = "gemini-embedding-001"
    gemini_embedding_model: str = ""

    # Task 1: SQLite storage
    database_url: str = "sqlite:///./storage/sqlite/opsflo.db"

    # Task 4: ChromaDB & ingestion settings
    chroma_persist_directory: str = "./storage/chroma"
    chroma_collection_name: str = "maintenance_documents"
    max_upload_size_mb: int = Field(default=10, ge=1, le=100)
    chunk_size: int = Field(default=1600, ge=100, le=8000)
    chunk_overlap: int = Field(default=240, ge=0, le=2000)
    rag_top_k: int = Field(default=5, ge=1, le=10)
    rag_min_similarity: float = Field(default=0.55, ge=-1.0, le=1.0)

    @property
    def active_embedding_model(self) -> str:
        """Prefer GEMINI_EMBEDDING_MODEL if explicitly set, else EMBEDDING_MODEL."""
        return self.gemini_embedding_model.strip() or self.embedding_model.strip()

    @property
    def cors_origins_list(self) -> List[str]:
        """Parse comma-separated CORS origins and strip trailing slashes."""
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def sqlite_db_path(self) -> Path:
        """Resolve filesystem path from a sqlite:/// URL."""
        prefix = "sqlite:///"
        raw = self.database_url
        if raw.startswith(prefix):
            return Path(raw[len(prefix):])
        return Path(raw)

    @property
    def chroma_path(self) -> Path:
        """Return ChromaDB persistence directory as a Path."""
        return Path(self.chroma_persist_directory)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
