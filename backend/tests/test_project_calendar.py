"""Authoritative project calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import get_args
from uuid import uuid4

from app.schemas.project_stats import ProjectLifecycle

from .conftest import PREFIX

_LIFECYCLES = list(get_args(ProjectLifecycle))
_KEYS = {"days", "total", "total_projects", "by_lifecycle", "newest_project_at", "generated_at"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/projects/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, model):
    client.app.state.store.put(collection, str(model.id), model.model_dump(mode="json"))
    return model


def _seed_org(client, name="Calendar Org"):
    from app.schemas.auth import Organization
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    return _put(
        client,
        Collections.ORGANIZATIONS,
        Organization(id=uuid4(), name=name, slug=f"org-{uuid4()}", created_at=utcnow()),
    )


def _seed_project(client, *, now=None, org_id=None, archived=False, name="Project"):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    return _put(
        client,
        Collections.PROJECTS,
        Project(
            id=uuid4(),
            org_id=org_id or uuid4(),
            name=name,
            description=None,
            created_by=uuid4(),
            created_at=now,
            updated_at=now,
            archived=archived,
        ),
    )


def _lifecycle_counts(entries):
    return [(entry["lifecycle"], entry["count"]) for entry in entries]


def test_project_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_projects"] == 0
    assert _lifecycle_counts(body["by_lifecycle"]) == [(value, 0) for value in _LIFECYCLES]
    assert body["newest_project_at"] is None
    assert body["generated_at"]


def test_project_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    _seed_org(client)
    # Day 1: two active + one archived.
    _seed_project(client, now=_DAY_1, archived=False)
    _seed_project(client, now=_DAY_1, archived=False)
    _seed_project(client, now=_DAY_1, archived=True)
    # Day 2: one archived.
    _seed_project(client, now=_DAY_2, archived=True)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [3, 1]
    assert set(body["days"][0]) == {"date", "count", "by_lifecycle"}
    assert _lifecycle_counts(body["days"][0]["by_lifecycle"]) == [
        ("active", 2),
        ("archived", 1),
    ]
    assert _lifecycle_counts(body["days"][1]["by_lifecycle"]) == [
        ("active", 0),
        ("archived", 1),
    ]
    assert body["total"] == 2
    assert body["total_projects"] == 4
    assert _lifecycle_counts(body["by_lifecycle"]) == [
        ("active", 2),
        ("archived", 2),
    ]
    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/projects/feed").json()
    assert body["total_projects"] == feed["total"]
    assert body["newest_project_at"] == feed["items"][0]["created_at"]


def test_project_calendar_lifecycle_filter_narrows_days_and_counts(client):
    _clear(client)
    _seed_org(client)
    _seed_project(client, now=_DAY_1, archived=False)
    _seed_project(client, now=_DAY_2, archived=True)

    body = _calendar(client, lifecycle="archived").json()
    assert body["total_projects"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-19"]
    assert _lifecycle_counts(body["days"][0]["by_lifecycle"]) == [
        ("active", 0),
        ("archived", 1),
    ]
    assert _lifecycle_counts(body["by_lifecycle"]) == [
        ("active", 0),
        ("archived", 1),
    ]
    feed = client.get(f"{PREFIX}/projects/feed", params={"lifecycle": "archived"}).json()
    assert body["total_projects"] == feed["total"]


def test_project_calendar_org_scope_and_unknown_org_zero_fill(client):
    _clear(client)
    first = _seed_org(client, "First Org")
    second = _seed_org(client, "Second Org")
    _seed_project(client, org_id=first.id, now=_DAY_1)
    _seed_project(client, org_id=second.id, now=_DAY_2)

    scoped = _calendar(client, org_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_projects"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]

    unknown = _calendar(client, org_id=str(uuid4()))
    assert unknown.status_code == 200
    assert unknown.json()["total_projects"] == 0
    assert unknown.json()["days"] == []
    assert unknown.headers["X-Request-ID"]


def test_project_calendar_limit_bounds_active_days(client):
    _clear(client)
    _seed_org(client)
    _seed_project(client, now=_DAY_1)
    _seed_project(client, now=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_projects"] == 2
    assert _lifecycle_counts(body["by_lifecycle"]) == [
        ("active", 2),
        ("archived", 0),
    ]


def test_project_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"lifecycle": "bogus"},
        {"org_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
