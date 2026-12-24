"""Page-preserving overlapping text chunker (character-based sentence-aware).

Trade-off note:
Uses a lightweight character-based approximation (~4 chars per token) rather than
pulling in a heavy tokenizer dependency. Default chunk_size=1600 (~400 tokens)
and chunk_overlap=240 (~60 tokens) can be tuned via environment variables
(e.g., 3200/480 for ~800/120 tokens). PDF pages are NEVER merged across page
boundaries so page-level source citations stay exact.
"""

import hashlib
import re
from typing import List

from app.modules.rag_assistant.schemas import (
    DocumentChunk,
    DocumentFileType,
    ExtractedPage,
)


def _find_split_point(text: str, start: int, target_end: int) -> int:
    """Prefer splitting at paragraph break, sentence boundary, or whitespace."""
    if target_end >= len(text):
        return len(text)

    window_start = start + int((target_end - start) * 0.5)
    window = text[window_start:target_end]

    # 1. Paragraph break
    para_idx = window.rfind("\n\n")
    if para_idx != -1:
        return window_start + para_idx + 2

    # 2. Sentence ending (. ! ?) followed by whitespace
    sentence_matches = list(re.finditer(r"[.!?]\s+", window))
    if sentence_matches:
        return window_start + sentence_matches[-1].end()

    # 3. Single newline or space
    for sep in ("\n", " "):
        idx = window.rfind(sep)
        if idx != -1:
            return window_start + idx + 1

    # 4. Hard fallback split if no delimiter exists
    return target_end


def split_text_with_overlap(
    text: str, chunk_size: int, chunk_overlap: int
) -> List[str]:
    """Split a single page/document string into non-empty overlapping chunks."""
    cleaned = text.strip()
    if not cleaned:
        return []
    if chunk_overlap >= chunk_size:
        raise ValueError("chunk_overlap must be smaller than chunk_size.")

    if len(cleaned) <= chunk_size:
        return [cleaned]

    chunks: List[str] = []
    start = 0
    length = len(cleaned)

    while start < length:
        target_end = min(start + chunk_size, length)
        end = _find_split_point(cleaned, start, target_end)
        piece = cleaned[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= length:
            break
        next_start = max(end - chunk_overlap, start + 1)
        # Advance to a clean word start if landing mid-word
        if next_start > 0 and next_start < length and cleaned[next_start - 1] != " ":
            space_idx = cleaned.find(" ", next_start)
            if space_idx != -1 and space_idx < end:
                next_start = space_idx + 1
        start = next_start

    return chunks


def chunk_document_pages(
    *,
    document_id: str,
    filename: str,
    source_type: DocumentFileType,
    pages: List[ExtractedPage],
    chunk_size: int,
    chunk_overlap: int,
) -> List[DocumentChunk]:
    """Chunk every extracted page independently, preserving page_number and stable IDs."""
    result: List[DocumentChunk] = []
    chunk_index = 0

    for page in pages:
        for piece in split_text_with_overlap(page.text, chunk_size, chunk_overlap):
            chunk_id = f"{document_id}_chunk_{chunk_index:04d}"
            chunk_hash = hashlib.sha256(piece.encode("utf-8")).hexdigest()
            result.append(
                DocumentChunk(
                    chunk_id=chunk_id,
                    document_id=document_id,
                    filename=filename,
                    source_type=source_type,
                    page_number=page.page_number,
                    chunk_index=chunk_index,
                    text=piece,
                    content_hash=chunk_hash,
                )
            )
            chunk_index += 1

    return result
