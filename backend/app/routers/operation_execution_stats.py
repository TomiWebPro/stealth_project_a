"""Authoritative per-operation execution statistics endpoint."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from ..deps import get_operation_execution_stats_repository
from ..repositories.operation_execution_stats import OperationExecutionStatsRepository
from ..schemas.operation_execution_stats import OperationExecutionStats

router = APIRouter(tags=["operations", "jobs", "stats"])


@router.get("/operations/{operation_id}/stats", response_model=OperationExecutionStats)
def get_operation_execution_stats(
    operation_id: str,
    stats: Annotated[
        OperationExecutionStatsRepository,
        Depends(get_operation_execution_stats_repository),
    ],
    project_id: Annotated[UUID | None, Query(description="Scope metrics to one project")] = None,
) -> OperationExecutionStats:
    """Return execution metrics for one catalog operation.

    Metrics are derived fresh from the authoritative job store; ``by_status``
    reuses the canonical job-status buckets so the view agrees with
    ``GET /jobs/stats``. An unknown operation uses the shared 404
    ``operation_not_found`` envelope, an unknown project ``project_not_found``,
    and a malformed project id the shared 422 envelope.
    """
    return stats.stats(operation_id=operation_id, project_id=project_id)


__all__ = ["router"]
