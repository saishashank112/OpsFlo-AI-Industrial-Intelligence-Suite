"""Bounded, untrusted-data XML context builder for Phase 8 grounded generation."""

import logging
import re
from typing import List, Tuple

from app.modules.rag_assistant.retrieval_schemas import RetrievedChunkItem

logger = logging.getLogger(__name__)

MAX_CONTEXT_CHARS = 12000

INJECTION_PATTERNS = re.compile(
    r"(ignore\s+(all\s+)?previous\s+instructions|"
    r"reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret)|"
    r"disregard\s+(the\s+)?rules|"
    r"you\s+are\s+now\s+|"
    r"override\s+system)",
    re.IGNORECASE,
)


def _escape_attr(value: str) -> str:
    return value.replace('"', "'").replace("<", "").replace(">", "")


def build_grounded_context(
    chunks: List[RetrievedChunkItem],
    *,
    max_chars: int = MAX_CONTEXT_CHARS,
) -> Tuple[str, List[RetrievedChunkItem]]:
    """Wrap retrieved chunks in explicit untrusted-data delimiters within max_chars.

    Returns (formatted_context_xml, included_chunks).
    """
    blocks: List[str] = []
    included: List[RetrievedChunkItem] = []
    total_len = 0

    for chunk in chunks:
        if INJECTION_PATTERNS.search(chunk.content):
            logger.warning(
                "Potential prompt-injection phrase detected in retrieved chunk '%s' (doc '%s'). "
                "Treating strictly as passive reference data.",
                chunk.chunk_id,
                chunk.document_id,
            )

        page_attr = str(chunk.page_number) if chunk.page_number is not None else "n/a"
        safe_filename = _escape_attr(chunk.filename)
        safe_chunk_id = _escape_attr(chunk.chunk_id)
        block = (
            f'<document_excerpt id="{safe_chunk_id}" source="{safe_filename}" page="{page_attr}">\n'
            f"{chunk.content}\n"
            f"</document_excerpt>"
        )

        if included and total_len + len(block) > max_chars:
            logger.info(
                "Context budget reached (%d chars); included %d of %d chunks.",
                max_chars,
                len(included),
                len(chunks),
            )
            break

        blocks.append(block)
        included.append(chunk)
        total_len += len(block)

    return "\n\n".join(blocks), included
