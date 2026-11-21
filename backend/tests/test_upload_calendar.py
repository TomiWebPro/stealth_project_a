"""Authoritative upload-ticket calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.repositories.uploads import UploadRecord
from app.schemas.auth import Project
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"days", "total", "total_uploads", "by_status", "newest_upload_at", "generated_at"}
_STATUSES = ["pending", "complete"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/uploads/calendar", params=params)


def _put(client, collection, key, model):
    client.app.state.store.put(collection, key, model.model_dump(mode="json"))
    return model


def _project(client, *, name="Calendar Project", created_at=None):
    now = created_at or _DAY_1
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    return _put(client, Collections.PROJECTS, str(project.id), project)


def _ticket(client, project_id, *, status="pending", created_at=None, filename="shot.png"):
    now = created_at or _DAY_1
    record = UploadRecord(
        upload_id=uuid4(),
        project_id=project_id,
        filename=filename,
        content_type="image/png",
        declared_size=128,
        size_bytes=64 if status == "complete" else 0,
        status=status,
        created_at=now,
        expires_at=now,
    )
    return _put(client, Collections.UPLOADS, str(record.upload_id), record)


def _counts(entries):
    return [(entry["status"], entry["count"]) for entry in entries]


def test_upload_calendar_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_uploads"] == 0
    assert _counts(body["by_status"]) == [(status, 0) for status in _STATUSES]
    assert body["newest_upload_at"] is None
    assert body["generated_at"]


def test_upload_calendar_groups_by_day_and_derives_totals(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    # Day 1: two complete + one pending. Day 2: one pending.
    _ticket(client, project.id, status="complete", created_at=_DAY_1)
    _ticket(client, project.id, status="complete", created_at=_DAY_1)
    _ticket(client, project.id, status="pending", created_at=_DAY_1)
    _ticket(client, project.id, status="pending", created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [3, 1]
    assert set(body["days"][0]) == {"date", "count", "by_status"}
    assert _counts(body["days"][0]["by_status"]) == [("pending", 1), ("complete", 2)]
    assert _counts(body["days"][1]["by_status"]) == [("pending", 1), ("complete", 0)]
    assert body["total"] == 2
    assert body["total_uploads"] == 4
    assert _counts(body["by_status"]) == [("pending", 2), ("complete", 2)]

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/uploads/feed").json()
    stats = client.get(f"{PREFIX}/uploads/stats").json()
    assert body["total_uploads"] == feed["total"] == stats["total_tickets"] == 4
    assert body["newest_upload_at"] == feed["items"][0]["created_at"] == stats["newest_upload_at"]
    assert _counts(body["by_status"]) == _counts(stats["by_status"])


def test_upload_calendar_project_scope_and_unknown_project(client):
    client.app.state.store.clear()
    first = _project(client, name="First", created_at=_DAY_1)
    second = _project(client, name="Second", created_at=_DAY_1)
    _ticket(client, first.id, status="complete", created_at=_DAY_1)
    _ticket(client, second.id, status="pending", created_at=_DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_uploads"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _counts(body["by_status"]) == [("pending", 0), ("complete", 1)]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_upload_calendar_limit_bounds_active_days_not_totals(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    _ticket(client, project.id, status="complete", created_at=_DAY_1)
    _ticket(client, project.id, status="pending", created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_uploads"] == 2
    assert _counts(body["by_status"]) == [("pending", 1), ("complete", 1)]


def test_upload_calendar_is_derived_live_from_the_store(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    ticket = _ticket(client, project.id, status="complete", created_at=_DAY_1)
    assert _calendar(client).json()["total_uploads"] == 1

    client.app.state.store.delete(Collections.UPLOADS, str(ticket.upload_id))
    assert _calendar(client).json()["total_uploads"] == 0


def test_upload_calendar_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
