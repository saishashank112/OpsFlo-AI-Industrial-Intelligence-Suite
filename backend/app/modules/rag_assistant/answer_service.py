"""Orchestrates Task 4 Phase 8 retrieval, grounded LLM generation & citation checks."""

import json
import logging
from typing import Dict, List, Optional, Tuple

from fastapi import status
from pydantic import ValidationError

from app.core.exceptions import AppException
from app.modules.rag_assistant.answer_prompts import (
    GROUNDED_SYSTEM_INSTRUCTION,
    build_answer_prompt,
    build_citation_retry_prompt,
)
from app.modules.rag_assistant.answer_schemas import (
    AnswerStatus,
    AskResponse,
    GroundingStatus,
    LLMAnswerDraft,
    VerifiedCitation,
)
from app.modules.rag_assistant.citation_validator import validate_citations
from app.modules.rag_assistant.context_builder import build_grounded_context
from app.modules.rag_assistant.grounding_validator import evaluate_grounding
from app.modules.rag_assistant.retrieval_schemas import (
    RetrievalStatus,
    RetrievedChunkItem,
)
from app.modules.rag_assistant.retrieval_service import RetrievalService
from app.providers.llm_provider import (
    LLMNotConfiguredError,
    LLMProvider,
    LLMProviderError,
    LLMRateLimitError,
    LLMTimeoutError,
)

logger = logging.getLogger(__name__)

SAFE_REFUSAL_MESSAGE = (
    "The uploaded maintenance documents do not contain enough verified information "
    "to answer this question safely. Please follow approved site procedures, consult "
    "qualified personnel, or upload relevant documentation."
)


class AnswerService:
    """Produces strictly evidence-grounded answers with allow-listed source citations."""

    def __init__(
        self,
        retrieval_service: RetrievalService,
        llm_provider: LLMProvider,
    ) -> None:
        self.retrieval_service = retrieval_service
        self.llm_provider = llm_provider

    def _call_and_parse(
        self, prompt: str
    ) -> Tuple[Optional[LLMAnswerDraft], Optional[str]]:
        try:
            raw = self.llm_provider.generate_text(
                prompt=prompt,
                system_instruction=GROUNDED_SYSTEM_INSTRUCTION,
            )
        except LLMNotConfiguredError as exc:
            raise AppException(
                "LLM provider is not configured (GEMINI_API_KEY missing).",
                code="LLM_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        except LLMTimeoutError as exc:
            raise AppException(
                "LLM provider timed out while generating an answer.",
                code="LLM_TIMEOUT",
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            ) from exc
        except LLMRateLimitError as exc:
            raise AppException(
                "LLM provider rate limit exceeded. Please try again later.",
                code="LLM_RATE_LIMITED",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            ) from exc
        except LLMProviderError as exc:
            raise AppException(
                "LLM provider failed while generating an answer.",
                code="LLM_PROVIDER_ERROR",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc

        try:
            parsed = json.loads(raw)
        except (json.JSONDecodeError, TypeError):
            logger.warning("LLM returned malformed JSON for grounded RAG answer.")
            return None, "invalid_json"

        try:
            return LLMAnswerDraft.model_validate(parsed), None
        except ValidationError:
            logger.warning("LLM JSON failed LLMAnswerDraft schema validation.")
            return None, "schema_validation_failed"

    def ask(self, query: str, top_k: int = 5) -> AskResponse:
        """Retrieve evidence, generate grounded answer, verify citations, or refuse safely."""
        cleaned_query = query.strip()

        # 1. Semantic retrieval (reuses Phase 7 verbatim; never duplicates logic)
        retrieval = self.retrieval_service.retrieve(query=cleaned_query, top_k=top_k)

        if retrieval.retrieval_status != RetrievalStatus.SUCCESS:
            status_map = {
                RetrievalStatus.NO_DOCUMENTS: AnswerStatus.NO_DOCUMENTS,
                RetrievalStatus.NO_INDEXED_CHUNKS: AnswerStatus.NO_INDEXED_CHUNKS,
                RetrievalStatus.NO_RELEVANT_RESULTS: AnswerStatus.NO_RELEVANT_RESULTS,
            }
            return AskResponse(
                query=cleaned_query,
                answer_status=status_map[retrieval.retrieval_status],
                answer=retrieval.message,
                citations=[],
                retrieval_count=0,
                grounding_status=GroundingStatus.NO_CONTEXT,
                message=retrieval.message,
            )

        # 2. Fail fast if LLM credentials are missing (never pretend an answer was generated)
        llm_health = self.llm_provider.health_check()
        if llm_health["status"] == "not_configured":
            raise AppException(
                "LLM provider is not configured (GEMINI_API_KEY missing). "
                "Cannot generate grounded answers without a live LLM.",
                code="LLM_NOT_CONFIGURED",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        # 3. Build bounded untrusted-data XML context
        context_xml, included_chunks = build_grounded_context(retrieval.results)
        allowed_chunks: Dict[str, RetrievedChunkItem] = {
            chunk.chunk_id: chunk for chunk in included_chunks
        }
        allowed_ids: List[str] = list(allowed_chunks.keys())

        # 4. Initial grounded generation attempt
        prompt = build_answer_prompt(cleaned_query, context_xml)
        draft, parse_error = self._call_and_parse(prompt)
        if parse_error is not None or draft is None:
            raise AppException(
                "LLM returned an invalid structured response. No unverified answer was displayed.",
                code="LLM_INVALID_RESPONSE",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )

        verified, rejected = validate_citations(draft.cited_chunk_ids, allowed_chunks)
        is_valid, answer_status, grounding_status = evaluate_grounding(
            draft, verified, rejected
        )

        # 5. Exactly ONE controlled retry if citation allow-list or grounding failed
        if not is_valid:
            logger.warning(
                "Initial grounded answer failed citation validation (rejected=%s, verified=%d); "
                "retrying once with explicit correction instruction.",
                rejected,
                len(verified),
            )
            retry_prompt = build_citation_retry_prompt(
                cleaned_query, context_xml, allowed_ids, rejected
            )
            retry_draft, retry_parse_error = self._call_and_parse(retry_prompt)
            if retry_parse_error is None and retry_draft is not None:
                verified, rejected = validate_citations(
                    retry_draft.cited_chunk_ids, allowed_chunks
                )
                is_valid, answer_status, grounding_status = evaluate_grounding(
                    retry_draft, verified, rejected
                )
                if is_valid:
                    draft = retry_draft

        # 6. Never silently accept fabricated or missing citations
        if not is_valid:
            logger.warning(
                "Grounded answer rejected after retry; returning safe insufficient_evidence response."
            )
            return AskResponse(
                query=cleaned_query,
                answer_status=AnswerStatus.INSUFFICIENT_EVIDENCE,
                answer=SAFE_REFUSAL_MESSAGE,
                citations=[],
                retrieval_count=len(included_chunks),
                grounding_status=GroundingStatus.INSUFFICIENT_EVIDENCE,
                message=(
                    "Generated response could not be verified against retrieved citations "
                    "and was withheld."
                ),
            )

        if answer_status == AnswerStatus.INSUFFICIENT_EVIDENCE:
            return AskResponse(
                query=cleaned_query,
                answer_status=AnswerStatus.INSUFFICIENT_EVIDENCE,
                answer=draft.answer,
                citations=[],
                retrieval_count=len(included_chunks),
                grounding_status=GroundingStatus.INSUFFICIENT_EVIDENCE,
                message=(
                    "The uploaded maintenance documents do not contain enough evidence "
                    "to answer this question."
                ),
            )

        return AskResponse(
            query=cleaned_query,
            answer_status=AnswerStatus.ANSWERED,
            answer=draft.answer,
            citations=verified,
            retrieval_count=len(included_chunks),
            grounding_status=GroundingStatus.GROUNDED,
            message="Answer generated from uploaded maintenance documentation.",
        )
