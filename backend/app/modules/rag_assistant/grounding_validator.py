"""Grounding validator ensuring answered responses have valid supporting citations."""

from typing import List, Tuple

from app.modules.rag_assistant.answer_schemas import (
    AnswerStatus,
    GroundingStatus,
    LLMAnswerDraft,
    VerifiedCitation,
)


def evaluate_grounding(
    draft: LLMAnswerDraft,
    verified_citations: List[VerifiedCitation],
    rejected_ids: List[str],
) -> Tuple[bool, AnswerStatus, GroundingStatus]:
    """Check whether an LLM draft satisfies grounding and citation rules.

    Returns (is_valid_terminal, answer_status, grounding_status).
    - If sufficient_evidence is False -> valid refusal (insufficient_evidence).
    - If sufficient_evidence is True and no invalid IDs and >=1 verified citation -> grounded.
    - Otherwise -> fails grounding check (triggers single retry or safe refusal).
    """
    if not draft.sufficient_evidence:
        return (
            True,
            AnswerStatus.INSUFFICIENT_EVIDENCE,
            GroundingStatus.INSUFFICIENT_EVIDENCE,
        )

    if rejected_ids or not verified_citations:
        return (
            False,
            AnswerStatus.INSUFFICIENT_EVIDENCE,
            GroundingStatus.INSUFFICIENT_EVIDENCE,
        )

    return (
        True,
        AnswerStatus.ANSWERED,
        GroundingStatus.GROUNDED,
    )
