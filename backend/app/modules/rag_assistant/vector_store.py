"""Reusable persistent ChromaDB vector store wrapper."""

import importlib.util
import logging
from pathlib import Path
from typing import Any, Dict, List

from app.modules.rag_assistant.metadata_builder import build_chunk_metadata
from app.modules.rag_assistant.schemas import DocumentChunk

logger = logging.getLogger(__name__)


class VectorStoreError(Exception):
    """Raised when ChromaDB initialization or operations fail."""


class ChromaVectorStore:
    """Manages a single reusable persistent ChromaDB client and collection."""

    def __init__(self, persist_directory: Path, collection_name: str) -> None:
        self.persist_directory = persist_directory
        self.collection_name = collection_name
        self._client: Any = None
        self._collection: Any = None

    def _ensure_initialized(self) -> Any:
        if self._collection is not None:
            return self._collection

        if importlib.util.find_spec("chromadb") is None:
            raise VectorStoreError(
                "ChromaDB package is not installed in the backend environment."
            )

        try:
            import chromadb

            self.persist_directory.mkdir(parents=True, exist_ok=True)
            self._client = chromadb.PersistentClient(path=str(self.persist_directory))
            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                metadata={"hnsw:space": "cosine"},
            )
            logger.info(
                "Initialized ChromaDB collection '%s' at %s",
                self.collection_name,
                self.persist_directory,
            )
            return self._collection
        except Exception as exc:
            logger.error("Failed to initialize ChromaDB: %s", exc)
            raise VectorStoreError(
                f"Failed to initialize persistent ChromaDB: {type(exc).__name__}"
            ) from exc

    def upsert_chunks(
        self, chunks: List[DocumentChunk], embeddings: List[List[float]]
    ) -> int:
        """Upsert chunk texts, embeddings, and metadata with stable chunk IDs."""
        if not chunks:
            return 0
        if len(chunks) != len(embeddings):
            raise VectorStoreError("Chunk count and embedding count must match.")

        collection = self._ensure_initialized()
        try:
            collection.upsert(
                ids=[c.chunk_id for c in chunks],
                documents=[c.text for c in chunks],
                embeddings=embeddings,
                metadatas=[build_chunk_metadata(c) for c in chunks],
            )
            return len(chunks)
        except Exception as exc:
            logger.error("ChromaDB upsert failed: %s", exc)
            raise VectorStoreError(
                f"Vector store upsert failed: {type(exc).__name__}"
            ) from exc

    def get_chunk_ids_by_document(self, document_id: str) -> List[str]:
        """Return all vector IDs associated with a document_id."""
        collection = self._ensure_initialized()
        try:
            result = collection.get(where={"document_id": document_id}, include=[])
            return list(result.get("ids") or [])
        except Exception as exc:
            raise VectorStoreError(
                f"Failed to query vector records: {type(exc).__name__}"
            ) from exc

    def delete_by_document_id(self, document_id: str) -> int:
        """Delete all vectors belonging to document_id. Returns count removed."""
        existing_ids = self.get_chunk_ids_by_document(document_id)
        if not existing_ids:
            return 0
        collection = self._ensure_initialized()
        try:
            collection.delete(where={"document_id": document_id})
            return len(existing_ids)
        except Exception as exc:
            logger.error("ChromaDB delete failed for document %s: %s", document_id, exc)
            raise VectorStoreError(
                f"Vector deletion failed: {type(exc).__name__}"
            ) from exc

    def query_similar(
        self, query_embedding: List[float], top_k: int
    ) -> List[Dict[str, Any]]:
        """Execute cosine-distance similarity search on the persistent ChromaDB collection."""
        if not query_embedding:
            raise VectorStoreError("Query embedding must not be empty.")

        collection = self._ensure_initialized()
        total = self.count()
        if total == 0:
            return []

        n_results = max(1, min(top_k, total))
        try:
            raw = collection.query(
                query_embeddings=[query_embedding],
                n_results=n_results,
                include=["documents", "metadatas", "distances"],
            )
        except Exception as exc:
            logger.error("ChromaDB similarity query failed: %s", exc)
            raise VectorStoreError(
                f"Vector similarity search failed: {type(exc).__name__}"
            ) from exc

        ids = (raw.get("ids") or [[]])[0]
        documents = (raw.get("documents") or [[]])[0]
        metadatas = (raw.get("metadatas") or [[]])[0]
        distances = (raw.get("distances") or [[]])[0]

        matches: List[Dict[str, Any]] = []
        for idx, chunk_id in enumerate(ids):
            matches.append(
                {
                    "chunk_id": chunk_id,
                    "content": documents[idx] if idx < len(documents) else "",
                    "metadata": metadatas[idx] if idx < len(metadatas) else {},
                    "distance": float(distances[idx]) if idx < len(distances) else None,
                }
            )
        return matches

    def count(self) -> int:
        """Return total number of stored vectors in the collection."""
        collection = self._ensure_initialized()
        try:
            return int(collection.count())
        except Exception as exc:
            raise VectorStoreError(
                f"Failed to count vector records: {type(exc).__name__}"
            ) from exc

    def health_check(self) -> Dict[str, Any]:
        """Return honest status for ChromaDB, storage directory, and collection."""
        storage_exists = self.persist_directory.exists()
        if importlib.util.find_spec("chromadb") is None:
            return {
                "chromadb": {
                    "status": "unavailable",
                    "message": "ChromaDB package is not installed.",
                },
                "collection": {
                    "name": self.collection_name,
                    "status": "unavailable",
                    "vector_count": None,
                },
                "storage_directory": {
                    "status": "ready" if storage_exists else "missing",
                    "message": "Persistence directory ready."
                    if storage_exists
                    else "Persistence directory has not been created yet.",
                },
            }

        try:
            vector_count = self.count()
            return {
                "chromadb": {
                    "status": "healthy",
                    "message": "Persistent ChromaDB client is ready.",
                },
                "collection": {
                    "name": self.collection_name,
                    "status": "healthy",
                    "vector_count": vector_count,
                    "distance_metric": "cosine",
                },
                "storage_directory": {
                    "status": "ready",
                    "message": "Persistence directory is accessible.",
                },
            }
        except VectorStoreError as exc:
            return {
                "chromadb": {
                    "status": "unhealthy",
                    "message": str(exc),
                },
                "collection": {
                    "name": self.collection_name,
                    "status": "unhealthy",
                    "vector_count": None,
                },
                "storage_directory": {
                    "status": "error",
                    "message": "Unable to access persistent storage directory.",
                },
            }
