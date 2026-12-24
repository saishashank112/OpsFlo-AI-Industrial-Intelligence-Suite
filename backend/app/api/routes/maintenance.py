"""Task 1 — Intelligent Maintenance Agent REST API routes."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.dependencies import get_maintenance_service
from app.modules.maintenance_agent.schemas import (
    ComplaintCategory,
    ComplaintCreateRequest,
    ComplaintPriority,
    ComplaintResponse,
    MaintenanceStatisticsResponse,
)
from app.modules.maintenance_agent.service import MaintenanceService

router = APIRouter(prefix="/maintenance", tags=["Maintenance Agent (Task 1)"])


@router.post(
    "/complaints",
    response_model=ComplaintResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Classify and store a maintenance complaint",
)
def create_complaint(
    payload: ComplaintCreateRequest,
    service: MaintenanceService = Depends(get_maintenance_service),
) -> ComplaintResponse:
    """Classify a free-text complaint, validate output, and persist in SQLite."""
    return service.submit_complaint(payload.complaint)


@router.get(
    "/complaints",
    response_model=List[ComplaintResponse],
    summary="List maintenance complaints with optional search and filters",
)
def list_complaints(
    search: Optional[str] = Query(default=None, description="Search complaint or reasoning text"),
    category: Optional[ComplaintCategory] = Query(default=None),
    priority: Optional[ComplaintPriority] = Query(default=None),
    service: MaintenanceService = Depends(get_maintenance_service),
) -> List[ComplaintResponse]:
    """Return stored complaints ordered newest-first."""
    return service.list_complaints(search=search, category=category, priority=priority)


@router.get(
    "/complaints/{complaint_id}",
    response_model=ComplaintResponse,
    summary="Get a single maintenance complaint by ID",
)
def get_complaint(
    complaint_id: str,
    service: MaintenanceService = Depends(get_maintenance_service),
) -> ComplaintResponse:
    """Fetch a stored complaint by UUID, returning 404 if not found."""
    record = service.get_complaint(complaint_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint '{complaint_id}' was not found.",
        )
    return record


@router.get(
    "/statistics",
    response_model=MaintenanceStatisticsResponse,
    summary="Get live maintenance statistics from SQLite",
)
def get_statistics(
    service: MaintenanceService = Depends(get_maintenance_service),
) -> MaintenanceStatisticsResponse:
    """Return real aggregate counts calculated from SQLite records."""
    return service.get_statistics()
