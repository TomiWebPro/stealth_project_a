"""Authoritative job event calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.operation import Job, JobEvent
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_events",
    "by_type",
    "newest_event_at",
    "generated_at",
}
_TYPES = ["status", "progress", "intermediate", "result", "error", "log"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_1_EARLY = datetime(2026, 11, 20, 8, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/events/calendar", params=params)


def _project(client, *, name="Calendar Event Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _job(client, project_id, *, operation_id="text-to-image"):
    job = Job(
        id=uuid4(),
        project_id=project_id,
        operation_id=operation_id,
        schema_version="1.0.0",
        status="queued",
        created_by=uuid4(),
        created_at=_DAY_1,
    )
    client.app.state.store.put(
        Collections.JOBS, str(job.id), job.model_dump(mode="json")
    )
    return job


def _event(client, job_id, seq, event_type, timestamp, **fields):
    event = JobEvent(
        type=event_type,
        job_id=job_id,
        seq=seq,
        timestamp=timestamp,
        **fields,
    )
    client.app.state.store.put(
        Collections.JOB_EVENTS,
        f"{job_id}:{seq:012d}",
        event.model_dump(mode="json"),
    )
    return event


def _counts(entries):
    return [(entry["type"], entry["count"]) for entry in entries]


def test_event_calendar_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_events"] == 0
    assert _counts(body["by_type"]) == [(event_type, 0) for event_type in _TYPES]
    assert body["newest_event_at"] is None
    assert body["generated_at"]


def test_event_calendar_groups_by_day_and_derives_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    job = _job(client, project["id"])
    # Day 1: two events (status + progress). Day 2: one error event.
    _event(client, job.id, 0, "status", _DAY_1)
    _event(client, job.id, 1, "progress", _DAY_1_EARLY)
    _event(client, job.id, 2, "error", _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_type"}
    assert _counts(body["days"][0]["by_type"]) == [
        (event_type, 1 if event_type in ("status", "progress") else 0)
        for event_type in _TYPES
    ]
    assert _counts(body["days"][1]["by_type"]) == [
        (event_type, 1 if event_type == "error" else 0) for event_type in _TYPES
    ]
    assert body["total"] == 2
    assert body["total_events"] == 3
    assert _counts(body["by_type"]) == [
        (event_type, 1 if event_type in ("status", "progress", "error") else 0)
        for event_type in _TYPES
    ]
    assert body["newest_event_at"] == _DAY_1.isoformat().replace("+00:00", "Z")

    # Calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/events/feed").json()
    stats = client.get(f"{PREFIX}/events/stats").json()
    assert body["total_events"] == feed["total"] == stats["total_events"] == 3
    assert body["newest_event_at"] == feed["items"][0]["timestamp"]


def test_event_calendar_type_filter_narrows_the_breakdown(client):
    client.app.state.store.clear()
    project = _project(client)
    job = _job(client, project["id"])
    _event(client, job.id, 0, "status", _DAY_1)
    _event(client, job.id, 1, "progress", _DAY_1)

    body = _calendar(client, type="status").json()
    assert body["total_events"] == 1
    assert body["total"] == 1
    assert body["days"][0]["count"] == 1
    assert _counts(body["by_type"]) == [
        (event_type, 1 if event_type == "status" else 0) for event_type in _TYPES
    ]


def test_event_calendar_project_scope(client):
    client.app.state.store.clear()
    first = _project(client, name="First")
    second = _project(client, name="Second")
    first_job = _job(client, first["id"])
    second_job = _job(client, second["id"])
    _event(client, first_job.id, 0, "status", _DAY_1)
    _event(client, second_job.id, 0, "error", _DAY_2)

    scoped = _calendar(client, project_id=first["id"])
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_events"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _counts(body["by_type"]) == [
        (event_type, 1 if event_type == "status" else 0) for event_type in _TYPES
    ]

    # Scope agrees with the feed under the same project filter.
    feed = client.get(f"{PREFIX}/events/feed", params={"project_id": first["id"]}).json()
    assert body["total_events"] == feed["total"] == 1

    unknown_project = _calendar(client, project_id=str(uuid4()))
    assert unknown_project.status_code == 404
    assert unknown_project.json()["error"]["code"] == "project_not_found"
    assert unknown_project.headers["X-Request-ID"]


def test_event_calendar_limit_bounds_active_days_not_totals(client):
    client.app.state.store.clear()
    project = _project(client)
    job = _job(client, project["id"])
    _event(client, job.id, 0, "status", _DAY_1)
    _event(client, job.id, 1, "error", _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_events"] == 2
    assert _counts(body["by_type"]) == [
        (event_type, 1 if event_type in ("status", "error") else 0)
        for event_type in _TYPES
    ]


def test_event_calendar_is_derived_live_from_the_store(client):
    client.app.state.store.clear()
    project = _project(client)
    job = _job(client, project["id"])
    event = _event(client, job.id, 0, "status", _DAY_1)
    assert _calendar(client).json()["total_events"] == 1

    client.app.state.store.delete(
        Collections.JOB_EVENTS, f"{job.id}:{event.seq:012d}"
    )
    assert _calendar(client).json()["total_events"] == 0


def test_event_calendar_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
        {"type": "not-a-type"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
