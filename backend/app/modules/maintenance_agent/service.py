"""Service layer coordinating Task 1 classification and SQLite persistence."""

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from app.database.repositories.maintenance_repository import MaintenanceRepository
from app.modules.maintenance_agent.classifier import MaintenanceClassifier
from app.modules.maintenance_agent.schemas import (
    ComplaintCategory,
    ComplaintPriority,
    ComplaintResponse,
    ComplaintStatus,
    MaintenanceStatisticsResponse,
)


class MaintenanceService:
    """Domain service independent of FastAPI HTTP concerns."""

    def __init__(
        self,
        repository: MaintenanceRepository,
        classifier: MaintenanceClassifier,
    ) -> None:
        self.repository = repository
        self.classifier = classifier

    def submit_complaint(self, complaint: str) -> ComplaintResponse:
        """Classify a complaint and persist the validated record in SQLite."""
        result = self.classifier.classify(complaint)
        now = datetime.now(timezone.utc).isoformat()
        record = {
            "id": str(uuid.uuid4()),
            "complaint": complaint,
            "category": result.category.value,
            "priority": result.priority.value,
            "reasoning": result.reasoning,
            "classification_method": result.classification_method.value,
            "fallback_reason": result.fallback_reason,
            "provider_status": result.provider_status,
            "status": ComplaintStatus.OPEN.value,
            "created_at": now,
            "updated_at": now,
        }
        saved = self.repository.create(record)
        return ComplaintResponse.model_validate(saved)

    def list_complaints(
        self,
        search: Optional[str] = None,
        category: Optional[ComplaintCategory] = None,
        priority: Optional[ComplaintPriority] = None,
    ) -> List[ComplaintResponse]:
        """Retrieve complaint history with optional search and enum filters."""
        rows = self.repository.list_complaints(
            search=search,
            category=category.value if category else None,
            priority=priority.value if priority else None,
        )
        return [ComplaintResponse.model_validate(row) for row in rows]

    def get_complaint(self, complaint_id: str) -> Optional[ComplaintResponse]:
        """Fetch a single complaint by ID, returning None if absent."""
        row = self.repository.get_by_id(complaint_id)
        return ComplaintResponse.model_validate(row) if row else None

    def get_statistics(self) -> MaintenanceStatisticsResponse:
        """Return live aggregate statistics from SQLite."""
        stats = self.repository.get_statistics()
        return MaintenanceStatisticsResponse.model_validate(stats)
