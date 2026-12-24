"""Metadata builder ensuring ChromaDB-compatible primitive field types."""

from typing import Dict, Union

from app.modules.rag_assistant.schemas import DocumentChunk

PrimitiveMetadataValue = Union[str, int, float, bool]


def build_chunk_metadata(chunk: DocumentChunk) -> Dict[str, PrimitiveMetadataValue]:
    """Build normalized metadata dictionary using only str/int/float/bool values."""
    metadata: Dict[str, PrimitiveMetadataValue] = {
        "chunk_id": chunk.chunk_id,
        "document_id": chunk.document_id,
        "filename": chunk.filename,
        "source_type": chunk.source_type.value,
        "chunk_index": int(chunk.chunk_index),
        "content_hash": chunk.content_hash,
        # Use -1 sentinel when page_number is unavailable (ChromaDB rejects None values)
        "page_number": int(chunk.page_number) if chunk.page_number is not None else -1,
    }
    return metadata
