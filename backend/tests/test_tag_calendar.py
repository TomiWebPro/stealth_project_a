"""Authoritative tag calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX
from .test_timeline import _put, _seed_project

_KEYS = {"days", "total", "total_tags", "by_project", "newest_tag_at", "generated_at"}
_DAY_KEYS = {"date", "count", "by_project"}
_PROJECT_COUNT_KEYS = {"project_id", "tags"}

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/tags/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_asset(client, project_id, *, now=None, tags=None, status="ready"):
    from app.schemas.asset import Asset, StorageRef
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Tagged Asset",
        status=status,
        creator_id=uuid4(),
        tags=tags or [],
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _project_counts(entries):
    return [(entry["project_id"], entry["tags"]) for entry in entries]


def test_tag_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_tags"] == 0
    assert body["by_project"] == []
    assert body["newest_tag_at"] is None
    assert body["generated_at"]


def test_tag_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    # Day 1: "hero" on two assets in the first project, "approved" on one.
    _seed_asset(client, first.id, now=_DAY_1, tags=["hero", "approved", "hero"])
    _seed_asset(client, first.id, now=_DAY_1, tags=["hero"])
    # Day 2: "villain" in the second project.
    _seed_asset(client, second.id, now=_DAY_2, tags=["villain"])

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert sum(day["count"] for day in body["days"]) == 3
    for day in body["days"]:
        assert set(day) == _DAY_KEYS
        for entry in day["by_project"]:
            assert set(entry) == _PROJECT_COUNT_KEYS
    # Day 1 has both tags attributed to the first project; day 2 to the second.
    assert _project_counts(body["days"][0]["by_project"]) == [(str(first.id), 2)]
    assert _project_counts(body["days"][1]["by_project"]) == [(str(second.id), 1)]
    assert body["total"] == 2
    assert body["total_tags"] == 3
    assert _project_counts(body["by_project"]) == [(str(first.id), 2), (str(second.id), 1)]
    assert body["newest_tag_at"] == _DAY_1.isoformat().replace("+00:00", "Z")

    # The calendar agrees with the authoritative feed/index it derives from.
    feed = client.get(f"{PREFIX}/tags/feed").json()
    facets = client.get(f"{PREFIX}/tags").json()
    assert body["total_tags"] == feed["total"] == facets["total"]
    assert body["newest_tag_at"] == max(item["newest_asset_at"] for item in feed["items"])


def test_tag_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, uuid4(), now=_DAY_1)
    second = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, first.id, now=_DAY_1, tags=["hero", "approved"])
    _seed_asset(client, second.id, now=_DAY_2, tags=["villain"])

    scoped = _calendar(client, project_id=str(first.id))
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_tags"] == 2
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _project_counts(body["by_project"]) == [(str(first.id), 2)]

    unknown = _calendar(client, project_id=str(uuid4()))
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_tag_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, project.id, now=_DAY_1, tags=["hero", "approved"])
    _seed_asset(client, project.id, now=_DAY_2, tags=["villain"])

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_tags"] == 3
    # Whole-scope breakdowns are never bounded by the page.
    assert _project_counts(body["by_project"]) == [(str(project.id), 3)]


def test_tag_calendar_excludes_deleted_assets(client):
    _clear(client)
    project = _seed_project(client, uuid4(), now=_DAY_1)
    _seed_asset(client, project.id, now=_DAY_1, tags=["kept"], status="ready")
    _seed_asset(client, project.id, now=_DAY_2, tags=["gone"], status="deleted")

    body = _calendar(client).json()
    assert body["total_tags"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["newest_tag_at"] == _DAY_1.isoformat().replace("+00:00", "Z")
    feed = client.get(f"{PREFIX}/tags/feed").json()
    assert {item["tag"] for item in feed["items"]} == {"kept"}


def test_tag_calendar_validation_errors(client):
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
