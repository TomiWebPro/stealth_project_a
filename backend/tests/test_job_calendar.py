"""Authoritative job calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import get_args
from uuid import uuid4

from app.schemas.operation import JobStatus

from .conftest import PREFIX
from .test_timeline import _clear, _seed_job, _seed_project

_STATUSES = list(get_args(JobStatus))
_KEYS = {"days", "total", "total_jobs", "by_status", "newest_job_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/jobs/calendar", params=params)


def _status_counts(entries):
    return [(entry["status"], entry["count"]) for entry in entries]


def test_job_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_jobs"] == 0
    assert _status_counts(body["by_status"]) == [(status, 0) for status in _STATUSES]
    assert body["newest_job_at"] is None
    assert body["generated_at"]


def test_job_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    # Day 1: two succeeded + one failed.
    _seed_job(client, project.id, now=_DAY_1, status="succeeded")
    _seed_job(client, project.id, now=_DAY_1, status="succeeded")
    _seed_job(client, project.id, now=_DAY_1, status="failed")
    # Day 2: one queued.
    _seed_job(client, project.id, now=_DAY_2, status="queued")

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [3, 1]
    assert set(body["days"][0]) == {"date", "count", "by_status"}
    assert _status_counts(body["days"][0]["by_status"]) == [
        ("queued", 0),
        ("running", 0),
        ("succeeded", 2),
        ("failed", 1),
        ("canceled", 0),
    ]
    assert _status_counts(body["days"][1]["by_status"]) == [
        ("queued", 1),
        ("running", 0),
        ("succeeded", 0),
        ("failed", 0),
        ("canceled", 0),
    ]
    assert body["total"] == 2
    assert body["total_jobs"] == 4
    assert _status_counts(body["by_status"]) == [
        ("queued", 1),
        ("running", 0),
        ("succeeded", 2),
        ("failed", 1),
        ("canceled", 0),
    ]
    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/jobs/feed").json()
    assert body["total_jobs"] == feed["total"]
    assert body["newest_job_at"] == feed["items"][0]["created_at"]


def test_job_calendar_status_filter_narrows_days_and_counts(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_job(client, project.id, now=_DAY_1, status="succeeded")
    _seed_job(client, project.id, now=_DAY_2, status="failed")

    body = _calendar(client, status="succeeded").json()
    assert body["total_jobs"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _status_counts(body["days"][0]["by_status"]) == [
        ("queued", 0),
        ("running", 0),
        ("succeeded", 1),
        ("failed", 0),
        ("canceled", 0),
    ]
    assert _status_counts(body["by_status"]) == [
        ("queued", 0),
        ("running", 0),
        ("succeeded", 1),
        ("failed", 0),
        ("canceled", 0),
    ]
    feed = client.get(f"{PREFIX}/jobs/feed", params={"status": "succeeded"}).json()
    assert body["total_jobs"] == feed["total"]


def test_job_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_job(client, first.id, now=_DAY_1, status="succeeded")
    _seed_job(client, second.id, now=_DAY_2, status="failed")

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_jobs"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_job_calendar_limit_bounds_active_days(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    for day in (_DAY_1, _DAY_2):
        _seed_job(client, project.id, now=day, status="succeeded")

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_jobs"] == 2
    assert _status_counts(body["by_status"]) == [
        ("queued", 0),
        ("running", 0),
        ("succeeded", 2),
        ("failed", 0),
        ("canceled", 0),
    ]


def test_job_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"status": "bogus"},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
