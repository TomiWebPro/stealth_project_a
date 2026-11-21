"""Authoritative comment calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"days", "total", "total_comments", "by_reference", "newest_comment_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/comments/calendar", params=params)


def _put(client, collection, model):
    client.app.state.store.put(collection, str(model.id), model.model_dump(mode="json"))
    return model


def _project(client, *, name="Calendar Project", created_at=None):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow

    now = created_at or utcnow()
    return _put(
        client,
        Collections.PROJECTS,
        Project(
            id=uuid4(),
            org_id=uuid4(),
            name=name,
            created_by=uuid4(),
            created_at=now,
            updated_at=now,
        ),
    )


def _comment(client, project_id, *, asset_id=None, created_at=None):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import Comment

    return _put(
        client,
        Collections.COMMENTS,
        Comment(
            id=uuid4(),
            project_id=project_id,
            asset_id=asset_id,
            author_id=uuid4(),
            body="A comment",
            created_at=created_at or utcnow(),
        ),
    )


def _counts(entries):
    return [(entry["reference"], entry["count"]) for entry in entries]


def _nonzero(entries):
    return [(entry["reference"], entry["count"]) for entry in entries if entry["count"] > 0]


def test_comment_calendar_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_comments"] == 0
    # by_reference is always zero-filled over the two canonical categories.
    assert _counts(body["by_reference"]) == [("asset", 0), ("project", 0)]
    assert body["newest_comment_at"] is None
    assert body["generated_at"]


def test_comment_calendar_groups_by_day_and_derives_totals(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    # Day 1: an asset reference + a project reference. Day 2: an asset reference.
    _comment(client, project.id, asset_id=uuid4(), created_at=_DAY_1)
    _comment(client, project.id, asset_id=None, created_at=_DAY_1)
    _comment(client, project.id, asset_id=uuid4(), created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_reference"}
    assert _nonzero(body["days"][0]["by_reference"]) == [("asset", 1), ("project", 1)]
    assert _nonzero(body["days"][1]["by_reference"]) == [("asset", 1)]
    assert body["total"] == 2
    assert body["total_comments"] == 3
    assert _nonzero(body["by_reference"]) == [("asset", 2), ("project", 1)]

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/comments/feed").json()
    stats = client.get(f"{PREFIX}/comments/stats").json()
    assert body["total_comments"] == feed["total"] == stats["total_comments"]
    assert body["newest_comment_at"] == feed["items"][0]["created_at"]
    assert _counts(body["by_reference"]) == _counts(stats["by_reference"])


def test_comment_calendar_project_scope_and_unknown_project(client):
    client.app.state.store.clear()
    first = _project(client, name="First", created_at=_DAY_1)
    second = _project(client, name="Second", created_at=_DAY_1)
    _comment(client, first.id, asset_id=uuid4(), created_at=_DAY_1)
    _comment(client, second.id, asset_id=uuid4(), created_at=_DAY_2)

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_comments"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_comment_calendar_limit_bounds_active_days_not_totals(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    _comment(client, project.id, asset_id=uuid4(), created_at=_DAY_1)
    _comment(client, project.id, asset_id=uuid4(), created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_comments"] == 2
    assert _nonzero(body["by_reference"]) == [("asset", 2)]


def test_comment_calendar_is_derived_live_from_the_store(client):
    client.app.state.store.clear()
    project = _project(client, created_at=_DAY_1)
    comment = _comment(client, project.id, asset_id=uuid4(), created_at=_DAY_1)
    assert _calendar(client).json()["total_comments"] == 1

    client.app.state.store.delete(Collections.COMMENTS, str(comment.id))
    assert _calendar(client).json()["total_comments"] == 0


def test_comment_calendar_validation_errors(client):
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
