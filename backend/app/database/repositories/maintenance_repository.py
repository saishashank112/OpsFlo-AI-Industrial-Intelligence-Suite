"""SQLite repository for Task 1 maintenance complaints."""

from pathlib import Path
from typing import Any, Dict, List, Optional

from app.database.models import init_maintenance_tables
from app.database.sqlite import get_sqlite_connection


class MaintenanceRepository:
    """Handles parameterized CRUD and statistics queries for maintenance_complaints."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        init_maintenance_tables(db_path)

    def create(self, record: Dict[str, Any]) -> Dict[str, Any]:
        """Persist a new complaint record inside a transaction."""
        query = """
            INSERT INTO maintenance_complaints (
                id,
                complaint,
                category,
                priority,
                reasoning,
                classification_method,
                fallback_reason,
                provider_status,
                status,
                created_at,
                updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """
        params = (
            record["id"],
            record["complaint"],
            record["category"],
            record["priority"],
            record["reasoning"],
            record["classification_method"],
            record.get("fallback_reason"),
            record["provider_status"],
            record["status"],
            record["created_at"],
            record["updated_at"],
        )
        conn = get_sqlite_connection(self.db_path)
        try:
            with conn:
                conn.execute(query, params)
            return dict(record)
        finally:
            conn.close()

    def get_by_id(self, complaint_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve a single complaint by UUID, or None if not found."""
        conn = get_sqlite_connection(self.db_path)
        try:
            row = conn.execute(
                "SELECT * FROM maintenance_complaints WHERE id = ?",
                (complaint_id,),
            ).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def list_complaints(
        self,
        search: Optional[str] = None,
        category: Optional[str] = None,
        priority: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """List complaints ordered newest-first with optional search and filters."""
        clauses: List[str] = []
        params: List[Any] = []

        if search and search.strip():
            like = f"%{search.strip()}%"
            clauses.append("(complaint LIKE ? OR reasoning LIKE ?)")
            params.extend([like, like])
        if category:
            clauses.append("category = ?")
            params.append(category)
        if priority:
            clauses.append("priority = ?")
            params.append(priority)

        sql = "SELECT * FROM maintenance_complaints"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        sql += " ORDER BY created_at DESC"

        conn = get_sqlite_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def get_statistics(self) -> Dict[str, Any]:
        """Compute live counts directly from stored SQLite records."""
        conn = get_sqlite_connection(self.db_path)
        try:
            total = conn.execute(
                "SELECT COUNT(*) AS count FROM maintenance_complaints"
            ).fetchone()["count"]

            def _counts_by(column: str, allowed: List[str]) -> Dict[str, int]:
                counts = {key: 0 for key in allowed}
                rows = conn.execute(
                    f"SELECT {column} AS label, COUNT(*) AS count "
                    f"FROM maintenance_complaints GROUP BY {column}"
                ).fetchall()
                for row in rows:
                    counts[row["label"]] = row["count"]
                return counts

            return {
                "total_complaints": total,
                "by_priority": _counts_by("priority", ["High", "Medium", "Low"]),
                "by_category": _counts_by(
                    "category", ["Electrical", "Mechanical", "Sensor", "Unknown"]
                ),
                "by_status": _counts_by(
                    "status", ["Open", "In Progress", "Resolved"]
                ),
                "by_classification_method": _counts_by(
                    "classification_method", ["llm", "deterministic_fallback"]
                ),
            }
        finally:
            conn.close()
