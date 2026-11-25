"""Authoritative workspace peak-activity directory contracts.

Every domain in the studio exposes its own ``GET /{domain}/calendar`` daily
activity view, but a command-center client still needs one request that answers
"when was each domain busiest, and how busy was it". This directory fills that
gap: one request for a zero-filled, deterministic ``peak_day``/``peak_count``
per canonical domain, reusing those calendar derivations directly (no second
index to drift; removing the router leaves no collection behind).

The canonical ``WorkspaceDomain`` literal is the single vocabulary shared with
the workspace calendar, stats rollup, domain and feed directories so a client
can reuse its filter chips. Every bucket is emitted in declaration order; the
two whole-scope values describe the whole filtered scope and are never bounded.
``total_peak_records`` sums each domain's busiest-day count (like the other
directories' whole-scope totals) and ``busiest_day`` is the date on which a
single domain saw its highest activity.

Mirrors ``frontend/src/types/workspacePeaks.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .workspace_domains import WorkspaceDomain


class WorkspacePeakEntry(ContractModel):
    """Busiest day of one canonical domain, from its own calendar derivation."""

    domain: WorkspaceDomain
    peak_day: str | None = None
    peak_count: int = Field(ge=0)


class WorkspacePeaks(ContractModel):
    """Zero-filled per-domain peak directory with whole-scope values."""

    peaks: list[WorkspacePeakEntry] = Field(default_factory=list)
    total_peak_records: int = Field(ge=0)
    busiest_day: str | None = None
    generated_at: Timestamp


__all__ = [
    "WorkspacePeakEntry",
    "WorkspacePeaks",
]
