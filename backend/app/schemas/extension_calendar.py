"""Authoritative extension-installation calendar contracts.

``GET /extensions/feed`` projects every installed extension newest-first and
``GET /extensions/stats`` aggregates them, but neither groups them into calendar
days — the shape an "installation activity" heatmap needs. This snapshot fills
that gap: installed extensions are bucketed by the UTC calendar day of their
``installed_at``, each day carrying a zero-filled per-type breakdown, plus
whole-scope totals and newest-install recency.

Everything is derived fresh from the same authoritative extension-feed
derivation as ``GET /extensions/feed`` on every call (no second index to drift;
removing the router leaves no collection behind). ``by_type`` reuses the canonical
``ExtensionTypeCount`` from ``/extensions/stats`` so the two views cannot
disagree. Only days that actually contain installations are returned — a client
can map them onto a calendar grid where absent days have zero activity — and they
are ordered newest-first by ISO date so the page is deterministic across the
in-memory and SQLite adapters. ``total`` (active days), ``total_extensions`` and
``by_type`` describe the whole filtered scope before the ``limit`` page.

Optional ``type``/``status`` scopes narrow the same derivation; invalid filter
values or an out-of-range limit use the shared 422 envelope at the router.

Mirrored in ``frontend/src/types/extensionCalendar.ts`` — parity is enforced by
``backend/tests/test_contract_parity.py``.
"""

from __future__ import annotations

from pydantic import Field

from .common import ContractModel, Timestamp
from .extension_stats import ExtensionTypeCount


class ExtensionCalendarDay(ContractModel):
    """Extensions installed on one UTC calendar day (``YYYY-MM-DD``)."""

    date: str
    count: int = Field(ge=0)
    by_type: list[ExtensionTypeCount] = Field(default_factory=list)


class ExtensionCalendar(ContractModel):
    """Newest-first page of active days plus whole-scope installation totals.

    ``total`` is the number of distinct active days and ``total_extensions`` the
    number of installations in scope, both before the ``limit`` page. ``by_type``
    is a zero-filled breakdown over the whole filtered scope and is never bounded
    by the page. ``newest_extension_at`` is ``None`` when there are no
    installations in scope.
    """

    days: list[ExtensionCalendarDay] = Field(default_factory=list)
    total: int = Field(ge=0)
    total_extensions: int = Field(ge=0)
    by_type: list[ExtensionTypeCount] = Field(default_factory=list)
    newest_extension_at: Timestamp | None = None
    generated_at: Timestamp


__all__ = ["ExtensionCalendar", "ExtensionCalendarDay"]
