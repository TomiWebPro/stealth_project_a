"""Authoritative retry calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import get_args
from uuid import uuid4

from app.schemas.operation import JobStatus
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_jobs",
    "total_retries",
    "by_status",
    "newest_retry_at",
    "generated_at",
}
_STATUSES = list(get_args(JobStatus))

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/retries/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Retry Calendar Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _job(client, project_id, operation_id="text-to-image"):
    response = client.post(
        f"{PREFIX}/jobs",
        json={
            "operation_id": operation_id,
            "schema_version": "1.0.0",
            "project_id": project_id,
        },
    )
    assert response.status_code == 201
    return response.json()


def _cancel(client, job_id):
    response = client.post(f"{PREFIX}/jobs/{job_id}/cancel")
    assert response.status_code == 200
    return response.json()


def _retry(client, job_id, key):
    response = client.post(
        f"{PREFIX}/jobs/{job_id}/retry",
        json={"idempotency_key": key},
    )
    assert response.status_code == 200
    return response.json()


def _retried_job(client, project_id, *keys, operation_id="text-to-image"):
    """Seed a job retried once per key via the authoritative write path."""
    job_id = _job(client, project_id, operation_id=operation_id)["id"]
    for key in keys:
        _cancel(client, job_id)
        _retry(client, job_id, key)
    return job_id


def _retimestamp(client, job_id, when):
    """Pin a retried job's recency signal to a controlled UTC day."""
    store = client.app.state.store
    doc = next(d for d in store.all(Collections.JOBS) if str(d["id"]) == job_id)
    doc["created_at"] = when.isoformat()
    doc["started_at"] = None
    doc["finished_at"] = None
    store.put(Collections.JOBS, job_id, doc)


def _status_counts(entries):
    return [(entry["status"], entry["jobs"]) for entry in entries]


def test_retry_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_jobs"] == 0
    assert body["total_retries"] == 0
    assert _status_counts(body["by_status"]) == [(status, 0) for status in _STATUSES]
    assert body["newest_retry_at"] is None
    assert body["generated_at"]


def test_retry_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _project(client)

    # Day 1: one job retried twice, one retried once.
    j1 = _retried_job(client, project["id"], "a", "b")
    _retimestamp(client, j1, _DAY_1)
    _retimestamp(client, _retried_job(client, project["id"], "c"), _DAY_1)
    # Day 2: one job retried once.
    _retimestamp(client, _retried_job(client, project["id"], "d"), _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_status"}
    # A retried job is queued again by the retry path, so all jobs land in queued.
    assert _status_counts(body["days"][0]["by_status"]) == [
        ("queued", 2),
        ("running", 0),
        ("succeeded", 0),
        ("failed", 0),
        ("canceled", 0),
    ]
    assert body["total"] == 2
    assert body["total_jobs"] == 3  # distinct retried jobs
    assert body["total_retries"] == 4  # accepted ledger entries (2 + 1 + 1)
    assert _status_counts(body["by_status"]) == [
        ("queued", 3),
        ("running", 0),
        ("succeeded", 0),
        ("failed", 0),
        ("canceled", 0),
    ]

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/retries/feed").json()
    assert body["total_jobs"] == feed["total"]
    assert body["newest_retry_at"] == feed["items"][0]["retried_at"]
    assert body["total_retries"] == sum(item["retries"] for item in feed["items"])


def test_retry_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    _retimestamp(client, _retried_job(client, first, "a", "b"), _DAY_1)
    _retimestamp(client, _retried_job(client, second, "c"), _DAY_2)

    scoped = _calendar(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_jobs"] == 1
    assert body["total_retries"] == 2
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]

    unknown = _calendar(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_retry_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    project = _project(client)["id"]
    _retimestamp(client, _retried_job(client, project, "a"), _DAY_1)
    _retimestamp(client, _retried_job(client, project, "b"), _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_jobs"] == 2
    assert body["total_retries"] == 2
    assert _status_counts(body["by_status"]) == [
        ("queued", 2),
        ("running", 0),
        ("succeeded", 0),
        ("failed", 0),
        ("canceled", 0),
    ]
    assert body["newest_retry_at"].startswith("2026-11-20T12:00:00")


def test_retry_calendar_is_derived_live_and_excludes_orphans(client):
    _clear(client)
    project = _project(client)["id"]
    job = _job(client, project)["id"]

    assert _calendar(client).json()["total_jobs"] == 0

    _cancel(client, job)
    _retry(client, job, "k1")
    first = _calendar(client).json()
    assert first["total_jobs"] == 1
    assert first["total_retries"] == 1

    # An idempotent replay does not create another retry.
    _retry(client, job, "k1")
    assert _calendar(client).json()["total_retries"] == 1

    # A second distinct key increments the count on the same job/day.
    _cancel(client, job)
    _retry(client, job, "k2")
    second = _calendar(client).json()
    assert second["total_jobs"] == 1
    assert second["total_retries"] == 2

    # A ledger entry whose job no longer exists is excluded.
    client.app.state.store.put(
        Collections.JOB_RETRIES, f"{uuid4()}:orphan", {"job_id": str(uuid4())}
    )
    assert _calendar(client).json()["total_retries"] == 2

    # Removing the job removes its retries from the calendar too.
    client.app.state.store.delete(Collections.JOBS, job)
    after = _calendar(client).json()
    assert after["total_jobs"] == 0
    assert after["total_retries"] == 0
    assert after["days"] == []
    assert after["newest_retry_at"] is None


def test_retry_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
