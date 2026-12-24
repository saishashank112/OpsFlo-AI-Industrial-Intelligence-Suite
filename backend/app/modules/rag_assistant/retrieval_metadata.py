"""Source traceability and metadata validation for retrieved ChromaDB chunks."""

import logging
from typing import Any, Dict, Optional, Set

from app.modules.rag_assistant.retrieval_filters import distance_to_similarity
from app.modules.rag_assistant.retrieval_schemas import RetrievedChunkItem

logger = logging.getLogger(__name__)

MAX_RETURNED_CONTENT_CHARS = 2400


def validate_retrieved_candidate(
    raw_match: Dict[str, Any],
    *,
    indexed_document_ids: Set[str],
    document_filenames: Dict[str, str],
) -> Optional[RetrievedChunkItem]:
    """Validate raw ChromaDB match metadata and confirm the source document is still indexed.

    Returns None (and logs a warning) if metadata is malformed or references a
    deleted / non-indexed document so fabricated or stale sources never leak.
    """
    chunk_id = str(raw_match.get("chunk_id") or "").strip()
    content = str(raw_match.get("content") or "").strip()
    metadata = raw_match.get("metadata") or {}
    distance = raw_match.get("distance")

    if not chunk_id or not content or distance is None:
        logger.warning("Skipping malformed vector match missing chunk_id/content/distance.")
        return None

    document_id = str(metadata.get("document_id") or "").strip()
    if not document_id:
        logger.warning("Skipping vector chunk '%s' missing document_id metadata.", chunk_id)
        return None

    if document_id not in indexed_document_ids:
        logger.warning(
            "Skipping stale vector chunk '%s' referencing non-indexed/deleted document '%s'.",
            chunk_id,
            document_id,
        )
        return None

    raw_chunk_index = metadata.get("chunk_index")
    if raw_chunk_index is None:
        logger.warning("Skipping vector chunk '%s' missing chunk_index metadata.", chunk_id)
        return None

    try:
        chunk_index = int(raw_chunk_index)
    except (TypeError, ValueError):
        logger.warning("Skipping vector chunk '%s' with invalid chunk_index.", chunk_id)
        return None

    raw_page = metadata.get("page_number")
    page_number: Optional[int] = None
    if raw_page is not None:
        try:
            parsed_page = int(raw_page)
            # Phase 6 stores -1 sentinel when TXT documents have no page number
            page_number = parsed_page if parsed_page >= 1 else None
        except (TypeError, ValueError):
            page_number = None

    filename = document_filenames.get(document_id) or str(metadata.get("filename") or "").strip()
    if not filename:
        logger.warning("Skipping vector chunk '%s' missing filename metadata.", chunk_id)
        return None

    truncated_content = (
        content[:MAX_RETURNED_CONTENT_CHARS].rstrip() + "…"
        if len(content) > MAX_RETURNED_CONTENT_CHARS
        else content
    )

    rounded_distance = round(float(distance), 4)
    return RetrievedChunkItem(
        chunk_id=chunk_id,
        document_id=document_id,
        filename=filename,
        page_number=page_number,
        chunk_index=chunk_index,
        content=truncated_content,
        distance=rounded_distance,
        similarity=distance_to_similarity(float(distance)),
    )
