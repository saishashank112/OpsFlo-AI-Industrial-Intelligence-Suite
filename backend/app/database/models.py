"""SQLite schema initialization for OpsFlo AI (Task 1 and Task 4 metadata)."""

import logging
from pathlib import Path

from app.database.sqlite import get_sqlite_connection

logger = logging.getLogger(__name__)

CREATE_MAINTENANCE_COMPLAINTS_SQL = """
CREATE TABLE IF NOT EXISTS maintenance_complaints (
    id TEXT PRIMARY KEY,
    complaint TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Electrical', 'Mechanical', 'Sensor', 'Unknown')),
    priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
    reasoning TEXT NOT NULL,
    classification_method TEXT NOT NULL CHECK (classification_method IN ('llm', 'deterministic_fallback')),
    fallback_reason TEXT NULL,
    provider_status TEXT NOT NULL CHECK (provider_status IN ('configured', 'not_configured', 'unavailable', 'rate_limited', 'error')),
    status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_complaints_category ON maintenance_complaints (category);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON maintenance_complaints (priority);
CREATE INDEX IF NOT EXISTS idx_complaints_method ON maintenance_complaints (classification_method);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON maintenance_complaints (created_at);
"""

CREATE_DOCUMENTS_SQL = """
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    original_filename TEXT NOT NULL,
    safe_filename TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'txt')),
    file_size INTEGER NOT NULL CHECK (file_size >= 0),
    content_hash TEXT NOT NULL UNIQUE,
    total_pages INTEGER NOT NULL DEFAULT 0 CHECK (total_pages >= 0),
    total_chunks INTEGER NOT NULL DEFAULT 0 CHECK (total_chunks >= 0),
    extraction_status TEXT NOT NULL DEFAULT 'pending' CHECK (extraction_status IN ('pending', 'extracted', 'failed')),
    indexing_status TEXT NOT NULL DEFAULT 'processing' CHECK (indexing_status IN ('processing', 'indexed', 'failed', 'deleting')),
    vector_collection TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    error_message TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_documents_file_type ON documents (file_type);
CREATE INDEX IF NOT EXISTS idx_documents_indexing_status ON documents (indexing_status);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents (created_at);
"""


def init_maintenance_tables(db_path: Path) -> None:
    """Create the Task 1 maintenance_complaints table and indexes if missing."""
    conn = get_sqlite_connection(db_path)
    try:
        conn.executescript(CREATE_MAINTENANCE_COMPLAINTS_SQL)
        conn.commit()
        logger.debug("Initialized maintenance_complaints table at %s", db_path)
    finally:
        conn.close()


def init_document_tables(db_path: Path) -> None:
    """Create the Task 4 documents metadata table and indexes if missing."""
    conn = get_sqlite_connection(db_path)
    try:
        conn.executescript(CREATE_DOCUMENTS_SQL)
        conn.commit()
        logger.debug("Initialized documents table at %s", db_path)
    finally:
        conn.close()


def init_all_tables(db_path: Path) -> None:
    """Initialize all SQLite tables for Task 1 and Task 4 metadata."""
    init_maintenance_tables(db_path)
    init_document_tables(db_path)
