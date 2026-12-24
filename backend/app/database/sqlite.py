"""SQLite connection helper and foundation health check."""

import logging
import sqlite3
from pathlib import Path
from typing import Dict

logger = logging.getLogger(__name__)


def ensure_sqlite_directory(db_path: Path) -> None:
    """Ensure the parent directory for the SQLite database file exists."""
    db_path.parent.mkdir(parents=True, exist_ok=True)


def get_sqlite_connection(db_path: Path) -> sqlite3.Connection:
    """Open a SQLite connection configured for row dict access."""
    ensure_sqlite_directory(db_path)
    conn = sqlite3.connect(str(db_path), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def check_sqlite_health(db_path: Path) -> Dict[str, str]:
    """Verify SQLite is reachable and able to execute a lightweight query."""
    try:
        conn = get_sqlite_connection(db_path)
        try:
            conn.execute("SELECT 1;").fetchone()
        finally:
            conn.close()
        return {
            "status": "healthy",
            "message": "SQLite connection verified.",
        }
    except Exception as exc:
        logger.error("SQLite health check failed: %s", exc)
        return {
            "status": "unhealthy",
            "message": f"SQLite connection failed: {type(exc).__name__}",
        }
