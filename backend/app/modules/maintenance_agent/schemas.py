"""Pydantic schemas and strict enums for Task 1 (Intelligent Maintenance Agent)."""

from enum import Enum
from typing import Dict, Optional

from pydantic import BaseModel, Field, field_validator

from app.providers.llm_provider import ProviderStatus


class ComplaintCategory(str, Enum):
    ELECTRICAL = "Electrical"
    MECHANICAL = "Mechanical"
    SENSOR = "Sensor"
    UNKNOWN = "Unknown"


class ComplaintPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class ComplaintStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"


class ClassificationMethod(str, Enum):
    LLM = "llm"
    DETERMINISTIC_FALLBACK = "deterministic_fallback"


class ComplaintCreateRequest(BaseModel):
    """Incoming payload for submitting a free-text maintenance complaint."""

    complaint: str = Field(
        ...,
        min_length=5,
        max_length=2000,
        description="Free-text description of the industrial maintenance issue.",
    )

    @field_validator("complaint")
    @classmethod
    def strip_and_require_text(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Complaint must contain at least 5 non-whitespace characters.")
        return cleaned


class ClassificationOutput(BaseModel):
    """Strict schema validating untrusted LLM JSON classification responses."""

    category: ComplaintCategory
    priority: ComplaintPriority
    reasoning: str = Field(..., min_length=5, max_length=600)

    @field_validator("reasoning")
    @classmethod
    def strip_reasoning(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Reasoning must not be empty.")
        return cleaned


class ClassificationResult(BaseModel):
    """Normalized classification outcome including transparent fallback metadata."""

    category: ComplaintCategory
    priority: ComplaintPriority
    reasoning: str
    classification_method: ClassificationMethod
    fallback_reason: Optional[str] = None
    provider_status: ProviderStatus


class ComplaintResponse(BaseModel):
    """Full persisted maintenance complaint record returned by the API."""

    id: str
    complaint: str
    category: ComplaintCategory
    priority: ComplaintPriority
    reasoning: str
    classification_method: ClassificationMethod
    fallback_reason: Optional[str] = None
    provider_status: ProviderStatus
    status: ComplaintStatus
    created_at: str
    updated_at: str


class MaintenanceStatisticsResponse(BaseModel):
    """Live aggregate counts computed directly from SQLite."""

    total_complaints: int
    by_priority: Dict[str, int]
    by_category: Dict[str, int]
    by_status: Dict[str, int]
    by_classification_method: Dict[str, int]
