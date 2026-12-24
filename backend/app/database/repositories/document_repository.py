"""SQLite repository for Task 4 document ingestion metadata."""

from pathlib import Path
from typing import Any, Dict, List, Optional

from app.database.models import init_document_tables
from app.database.sqlite import get_sqlite_connection


class DocumentRepository:
    """Handles parameterized CRUD and duplicate lookups for the documents table."""

    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        init_document_tables(db_path)

    def create(self, record: Dict[str, Any]) -> Dict[str, Any]:
        """Insert a new document metadata record inside a transaction."""
        query = """
            INSERT INTO documents (
                id,
                original_filename,
                safe_filename,
                file_type,
                file_size,
                content_hash,
                total_pages,
                total_chunks,
                extraction_status,
                indexing_status,
                vector_collection,
                created_at,
                updated_at,
                error_message
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """
        params = (
            record["id"],
            record["original_filename"],
            record["safe_filename"],
            record["file_type"],
            record["file_size"],
            record["content_hash"],
            record.get("total_pages", 0),
            record.get("total_chunks", 0),
            record.get("extraction_status", "pending"),
            record.get("indexing_status", "processing"),
            record["vector_collection"],
            record["created_at"],
            record["updated_at"],
            record.get("error_message"),
        )
        conn = get_sqlite_connection(self.db_path)
        try:
            with conn:
                conn.execute(query, params)
            return dict(record)
        finally:
            conn.close()

    def get_by_id(self, document_id: str) -> Optional[Dict[str, Any]]:
        """Fetch a single document metadata record by UUID."""
        conn = get_sqlite_connection(self.db_path)
        try:
            row = conn.execute(
                "SELECT * FROM documents WHERE id = ?",
                (document_id,),
            ).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def get_by_content_hash(self, content_hash: str) -> Optional[Dict[str, Any]]:
        """Look up an existing document by SHA-256 content hash."""
        conn = get_sqlite_connection(self.db_path)
        try:
            row = conn.execute(
                "SELECT * FROM documents WHERE content_hash = ?",
                (content_hash,),
            ).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def list_documents(
        self,
        search: Optional[str] = None,
        file_type: Optional[str] = None,
        indexing_status: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """List documents ordered newest-first with optional search and filters."""
        clauses: List[str] = []
        params: List[Any] = []

        if search and search.strip():
            like = f"%{search.strip()}%"
            clauses.append("(original_filename LIKE ? OR safe_filename LIKE ?)")
            params.extend([like, like])
        if file_type:
            clauses.append("file_type = ?")
            params.append(file_type)
        if indexing_status:
            clauses.append("indexing_status = ?")
            params.append(indexing_status)

        sql = "SELECT * FROM documents"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        sql += " ORDER BY created_at DESC, id ASC"

        conn = get_sqlite_connection(self.db_path)
        try:
            rows = conn.execute(sql, params).fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def update_status(
        self,
        document_id: str,
        *,
        updated_at: str,
        indexing_status: Optional[str] = None,
        extraction_status: Optional[str] = None,
        total_pages: Optional[int] = None,
        total_chunks: Optional[int] = None,
        error_message: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """Update document lifecycle status and metrics safely."""
        fields: List[str] = ["updated_at = ?", "error_message = ?"]
        params: List[Any] = [updated_at, error_message]

        if indexing_status is not None:
            fields.append("indexing_status = ?")
            params.append(indexing_status)
        if extraction_status is not None:
            fields.append("extraction_status = ?")
            params.append(extraction_status)
        if total_pages is not None:
            fields.append("total_pages = ?")
            params.append(total_pages)
        if total_chunks is not None:
            fields.append("total_chunks = ?")
            params.append(total_chunks)

        params.append(document_id)
        sql = f"UPDATE documents SET {', '.join(fields)} WHERE id = ?"

        conn = get_sqlite_connection(self.db_path)
        try:
            with conn:
                conn.execute(sql, params)
            return self.get_by_id(document_id)
        finally:
            conn.close()

    def delete(self, document_id: str) -> bool:
        """Delete a document metadata row by ID. Returns True if deleted."""
        conn = get_sqlite_connection(self.db_path)
        try:
            with conn:
                cursor = conn.execute(
                    "DELETE FROM documents WHERE id = ?",
                    (document_id,),
                )
            return cursor.rowcount > 0
        finally:
            conn.close()

    def count_indexed(self) -> int:
        """Return count of successfully indexed documents."""
        conn = get_sqlite_connection(self.db_path)
        try:
            row = conn.execute(
                "SELECT COUNT(*) AS count FROM documents WHERE indexing_status = 'indexed'"
            ).fetchone()
            return int(row["count"])
        finally:
            conn.close()
