"""Allow-list citation validator deriving all metadata strictly from trusted retrieval."""

import logging
from typing import Dict, List, Tuple

from app.modules.rag_assistant.answer_schemas import VerifiedCitation
from app.modules.rag_assistant.retrieval_schemas import RetrievedChunkItem

logger = logging.getLogger(__name__)

MAX_EXCERPT_CHARS = 500


def validate_citations(
    cited_chunk_ids: List[str],
    allowed_chunks: Dict[str, RetrievedChunkItem],
) -> Tuple[List[VerifiedCitation], List[str]]:
    """Validate LLM-proposed chunk IDs against retrieved allow-list and deduplicate.

    All source metadata (document_id, filename, page_number, excerpt) is copied
    exclusively from trusted RetrievedChunkItem records — never from LLM output.
    """
    verified: List[VerifiedCitation] = []
    rejected: List[str] = []
    seen = set()

    for raw_id in cited_chunk_ids:
        chunk_id = str(raw_id or "").strip()
        if not chunk_id:
            continue
        if chunk_id in seen:
            continue
        seen.add(chunk_id)

        source = allowed_chunks.get(chunk_id)
        if source is None:
            logger.warning("Rejected fabricated or unretrieved citation id '%s'.", chunk_id)
            rejected.append(chunk_id)
            continue

        excerpt = (
            source.content[:MAX_EXCERPT_CHARS].rstrip() + "…"
            if len(source.content) > MAX_EXCERPT_CHARS
            else source.content
        )
        verified.append(
            VerifiedCitation(
                chunk_id=source.chunk_id,
                document_id=source.document_id,
                filename=source.filename,
                page_number=source.page_number,
                excerpt=excerpt,
            )
        )

    return verified, rejected
