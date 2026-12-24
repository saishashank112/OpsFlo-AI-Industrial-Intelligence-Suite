"""Distance-to-similarity conversion and relevance threshold filtering.

Metric convention (ChromaDB collection configured with hnsw:space = 'cosine'):
- ChromaDB cosine distance ranges from 0.0 (identical) to 2.0 (opposite).
- Cosine similarity is represented as: similarity = 1.0 - distance (range -1.0 to 1.0).
- Note: similarity is a relevance score, NOT a calibrated probability or percentage.
"""

from typing import List

from app.modules.rag_assistant.retrieval_schemas import RetrievedChunkItem


def distance_to_similarity(distance: float) -> float:
    """Convert ChromaDB cosine distance (0..2) into cosine similarity (-1..1)."""
    return round(1.0 - float(distance), 4)


def filter_and_rank_results(
    candidates: List[RetrievedChunkItem],
    *,
    min_similarity: float,
    top_k: int,
) -> List[RetrievedChunkItem]:
    """Keep only chunks meeting min_similarity, sorted highest similarity first."""
    qualified = [item for item in candidates if item.similarity >= min_similarity]
    qualified.sort(key=lambda item: (-item.similarity, item.distance, item.chunk_index))
    return qualified[:top_k]
