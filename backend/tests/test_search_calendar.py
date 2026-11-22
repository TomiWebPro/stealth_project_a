"""Authoritative search-document calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"days", "total", "total_documents", "by_kind", "newest_document_at", "generated_at"}
_KINDS = ["project", "asset", "conversation"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/search/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_project(client, updated_at, *, project_id=None, name="Calendar Project"):
    from app.schemas.auth import Project

    project_id = project_id or uuid4()
    project = Project(
        id=project_id,
        org_id=uuid4(),
        name=name,
        created_by=uuid4(),
        created_at=updated_at,
        updated_at=updated_at,
    )
    client.app.state.store.put(
        Collections.PROJECTS, str(project_id), project.model_dump(mode="json")
    )
    return project_id


def _seed_asset(client, project_id, updated_at, *, status="ready"):
    from app.schemas.asset import Asset, StorageRef

    asset_id = uuid4()
    asset = Asset(
        id=asset_id,
        project_id=project_id,
        type="image",
        name="Calendar Asset",
        status=status,
        creator_id=uuid4(),
        storage=StorageRef(
            backend="local",
            key="Output/calendar.png",
            size_bytes=0,
            content_type="image/png",
        ),
        created_at=updated_at,
        updated_at=updated_at,
    )
    client.app.state.store.put(
        Collections.ASSETS, str(asset_id), asset.model_dump(mode="json")
    )
    return asset_id


def _seed_conversation(client, project_id, updated_at):
    from app.schemas.conversation import Conversation

    conversation_id = uuid4()
    conversation = Conversation(
        id=conversation_id,
        project_id=project_id,
        title="Calendar Conversation",
        created_by=uuid4(),
        created_at=updated_at,
        updated_at=updated_at,
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS,
        str(conversation_id),
        conversation.model_dump(mode="json"),
    )
    return conversation_id


def _kind_counts(entries):
    return [(entry["kind"], entry["count"]) for entry in entries]


def test_search_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_documents"] == 0
    assert _kind_counts(body["by_kind"]) == [(kind, 0) for kind in _KINDS]
    assert body["newest_document_at"] is None
    assert body["generated_at"]


def test_search_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    p1 = _seed_project(client, _DAY_1, name="P1")
    _seed_asset(client, p1, _DAY_1)
    _seed_conversation(client, p1, _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_kind"}
    assert _kind_counts(body["days"][0]["by_kind"]) == [
        ("project", 1),
        ("asset", 1),
        ("conversation", 0),
    ]
    assert body["total"] == 2
    assert body["total_documents"] == 3
    assert _kind_counts(body["by_kind"]) == [
        ("project", 1),
        ("asset", 1),
        ("conversation", 1),
    ]
    assert body["newest_document_at"].startswith("2026-11-20T12:00:00")

    # The calendar agrees with the authoritative feed and stats it derives from.
    feed = client.get(f"{PREFIX}/search/feed").json()
    stats = client.get(f"{PREFIX}/search/stats").json()
    assert body["total_documents"] == feed["total"] == stats["total_documents"]
    assert body["newest_document_at"] == feed["items"][0]["updated_at"]


def test_search_calendar_project_and_kind_filters(client):
    _clear(client)
    p1 = _seed_project(client, _DAY_1, name="P1")
    p2 = _seed_project(client, _DAY_2, name="P2")
    _seed_asset(client, p1, _DAY_1)
    _seed_conversation(client, p2, _DAY_2)

    # A kind filter narrows items and the whole-scope breakdown together.
    assets = _calendar(client, kind="asset").json()
    assert assets["total_documents"] == 1
    assert _kind_counts(assets["by_kind"]) == [
        ("project", 0),
        ("asset", 1),
        ("conversation", 0),
    ]

    # A project scope narrows the same derivation (both kinds in that project).
    scoped = _calendar(client, project_id=str(p1)).json()
    assert scoped["total_documents"] == 2
    assert [day["date"] for day in scoped["days"]] == ["2026-11-20"]
    assert _kind_counts(scoped["by_kind"]) == [
        ("project", 1),
        ("asset", 1),
        ("conversation", 0),
    ]


def test_search_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    p1 = _seed_project(client, _DAY_1, name="P1")
    _seed_conversation(client, p1, _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_documents"] == 2
    assert _kind_counts(body["by_kind"]) == [
        ("project", 1),
        ("asset", 0),
        ("conversation", 1),
    ]
    assert body["newest_document_at"].startswith("2026-11-20T12:00:00")


def test_search_calendar_is_derived_live(client):
    _clear(client)

    assert _calendar(client).json()["total_documents"] == 0

    p1 = _seed_project(client, _DAY_1, name="P1")
    first = _calendar(client).json()
    assert first["total_documents"] == 1

    # A second document on the same day increments the day count.
    _seed_asset(client, p1, _DAY_1)
    second = _calendar(client).json()
    assert second["total_documents"] == 2
    assert [day["count"] for day in second["days"]] == [2]

    # Removing the underlying records empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_documents"] == 0
    assert after["days"] == []
    assert after["newest_document_at"] is None


def test_search_calendar_excludes_soft_deleted_assets(client):
    _clear(client)
    p1 = _seed_project(client, _DAY_1, name="P1")
    _seed_asset(client, p1, _DAY_1, status="deleted")
    _seed_conversation(client, p1, _DAY_2)

    body = _calendar(client).json()
    assert body["total_documents"] == 2  # project + conversation, no deleted asset
    assert _kind_counts(body["by_kind"]) == [
        ("project", 1),
        ("asset", 0),
        ("conversation", 1),
    ]


def test_search_calendar_unknown_project_uses_404_envelope(client):
    _clear(client)
    response = _calendar(client, project_id=str(uuid4()))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "project_not_found"
    assert response.headers["X-Request-ID"]


def test_search_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"kind": "not-a-kind"},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
