"""Authoritative event-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX
from .test_event_feed import _clear_events, _job, _project, _put_event

_KEYS = {
    "counts",
    "by_type",
    "by_job",
    "recent_events",
    "newest_event_at",
    "generated_at",
}
_COUNT_KEYS = {"total_events", "total_jobs"}
_TYPE_KEYS = {"type", "count"}
_JOB_KEYS = {"job_id", "events", "newest_event_at"}
_EVENT_KEYS = {
    "job_id",
    "seq",
    "type",
    "operation_id",
    "project_id",
    "project_name",
    "status",
    "progress",
    "message",
    "asset_id",
    "error",
    "timestamp",
}
_TYPES = ["status", "progress", "intermediate", "result", "error", "log"]


def _clear(client):
    client.app.state.store.clear()


def _overview(client, **params):
    return client.get(f"{PREFIX}/events/overview", params=params)


def _event_key(item):
    return (item["job_id"], item["seq"])


def test_event_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_events": 0, "total_jobs": 0}
    assert body["by_type"] == [{"type": t, "count": 0} for t in _TYPES]
    assert body["by_job"] == []
    assert body["recent_events"] == []
    assert body["newest_event_at"] is None
    assert body["generated_at"]


def test_event_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    project = _project(client, name="Overview Project")["id"]
    j1 = _job(client, project)["id"]
    j2 = _job(client, project)["id"]
    _clear_events(client)

    now = utcnow()
    _put_event(client, j1, 0, "status", timestamp=now - timedelta(seconds=9))
    _put_event(client, j1, 1, "progress", timestamp=now - timedelta(seconds=5))
    _put_event(client, j2, 0, "result", timestamp=now - timedelta(seconds=2))
    _put_event(client, j2, 1, "error", timestamp=now)

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/events/stats").json()
    feed = client.get(f"{PREFIX}/events/feed", params={"limit": 50}).json()

    # Whole-scope counts, breakdowns and recency agree with /events/stats.
    assert body["counts"] == {
        "total_events": stats["total_events"],
        "total_jobs": stats["total_jobs"],
    }
    assert body["counts"] == {"total_events": 4, "total_jobs": 2}
    assert body["by_type"] == stats["by_type"]
    assert body["by_job"] == stats["by_job"]
    assert body["newest_event_at"] == stats["newest_event_at"]

    # by_type is zero-filled over the six canonical event types.
    assert [row["type"] for row in body["by_type"]] == _TYPES
    assert all(set(row) == _TYPE_KEYS for row in body["by_type"])
    assert all(set(row) == _JOB_KEYS for row in body["by_job"])

    # recent_events is the bounded newest-first page from /events/feed and the
    # recency signal is whole-scope (never bounded by the page).
    assert [_event_key(row) for row in body["recent_events"]] == [
        _event_key(row) for row in feed["items"][:2]
    ]
    assert _event_key(body["recent_events"][0]) == (str(j2), 1)
    assert all(set(row) == _EVENT_KEYS for row in body["recent_events"])
    assert body["newest_event_at"] == feed["items"][0]["timestamp"]


def test_event_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    scoped = _project(client, name="Scoped")["id"]
    other = _project(client, name="Other")["id"]
    js = _job(client, scoped)["id"]
    jo = _job(client, other)["id"]
    _clear_events(client)

    now = utcnow()
    _put_event(client, js, 0, "status", timestamp=now)
    _put_event(client, jo, 0, "status", timestamp=now)
    _put_event(client, jo, 1, "progress", timestamp=now + timedelta(seconds=1))

    response = _overview(client, project_id=scoped)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/events/stats", params={"project_id": scoped}).json()
    feed = client.get(f"{PREFIX}/events/feed", params={"project_id": scoped}).json()
    assert body["counts"] == {
        "total_events": stats["total_events"],
        "total_jobs": stats["total_jobs"],
    }
    assert body["counts"] == {"total_events": 1, "total_jobs": 1}
    assert body["by_type"] == stats["by_type"]
    assert body["by_job"] == stats["by_job"]
    assert [_event_key(row) for row in body["recent_events"]] == [
        _event_key(row) for row in feed["items"]
    ]
    assert all(row["project_id"] == str(scoped) for row in body["recent_events"])

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_event_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, name="Page")["id"]
    job = _job(client, project)["id"]
    _clear_events(client)

    now = utcnow()
    for idx in range(3):
        _put_event(client, job, idx, "progress", timestamp=now + timedelta(seconds=idx))

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_events"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_events"] == 3
    assert body["by_job"][0]["events"] == 3
    # Recency is whole-scope, not just the bounded page.
    assert body["newest_event_at"] == body["recent_events"][0]["timestamp"]


def test_event_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_events"] == 0
    assert first["recent_events"] == []
    assert first["newest_event_at"] is None

    project = _project(client, name="Live")["id"]
    job = _job(client, project)["id"]
    _clear_events(client)
    event = _put_event(client, job, 0, "status")

    second = _overview(client).json()
    assert second["counts"]["total_events"] == 1
    assert second["by_job"][0]["job_id"] == str(job)
    assert len(second["recent_events"]) == 1
    assert second["newest_event_at"] == event.timestamp.isoformat().replace("+00:00", "Z")

    client.app.state.store.delete(Collections.JOB_EVENTS, f"{job}:{event.seq:012d}")
    after = _overview(client).json()
    assert after["counts"]["total_events"] == 0
    assert after["recent_events"] == []
    assert after["newest_event_at"] is None


def test_event_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
