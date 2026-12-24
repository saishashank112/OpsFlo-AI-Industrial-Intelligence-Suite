"""Shared pytest fixtures for OpsFlo AI backend tests."""

from pathlib import Path
from typing import Iterator

import pytest
from fastapi.testclient import TestClient

from app.api.dependencies import get_app_settings
from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    """Provide isolated settings backed by temporary SQLite and ChromaDB paths."""
    return Settings(
        environment="test",
        database_url=f"sqlite:///{(tmp_path / 'test_opsflo.db').as_posix()}",
        chroma_persist_directory=str(tmp_path / "chroma"),
        gemini_api_key="",
        cors_origins="http://localhost:5173",
    )


@pytest.fixture
def client(test_settings: Settings) -> Iterator[TestClient]:
    """Provide a FastAPI TestClient wired to isolated test settings."""
    app = create_app()
    app.dependency_overrides[get_app_settings] = lambda: test_settings
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
