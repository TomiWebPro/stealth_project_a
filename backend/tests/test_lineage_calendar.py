"""Authoritative lineage calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import get_args
from uuid import uuid4

from app.schemas.asset import AssetRelationship, RelationshipType
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_relationships",
    "by_type",
    "newest_relationship_at",
    "generated_at",
}
_TYPES = list(get_args(RelationshipType))

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/lineage/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Lineage Calendar Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name):
    response = client.post(
        f"{PREFIX}/assets/register",
        json={
            "project_id": project_id,
            "type": "image",
            "name": name,
            "storage": {
                "backend": "local",
                "key": f"Output/{name}.png",
                "size_bytes": 16,
                "content_type": "image/png",
            },
        },
    )
    assert response.status_code == 201
    return response.json()


def _link(client, from_id, to_id, rel_type, when):
    """Put a typed relationship with a pinned UTC creation time in the store."""
    rel = AssetRelationship(
        id=uuid4(),
        from_asset_id=from_id,
        to_asset_id=to_id,
        type=rel_type,
        created_at=when,
    )
    client.app.state.store.put(
        Collections.ASSET_RELATIONSHIPS,
        str(rel.id),
        rel.model_dump(mode="json"),
    )
    return rel


def _soft_delete(client, asset_id):
    store = client.app.state.store
    doc = next(d for d in store.all(Collections.ASSETS) if str(d["id"]) == asset_id)
    doc["status"] = "deleted"
    store.put(Collections.ASSETS, asset_id, doc)


def _type_counts(entries):
    return [(entry["type"], entry["count"]) for entry in entries]


def test_lineage_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_relationships"] == 0
    assert _type_counts(body["by_type"]) == [(t, 0) for t in _TYPES]
    assert body["newest_relationship_at"] is None
    assert body["generated_at"]


def test_lineage_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _project(client)
    a = _asset(client, project["id"], "Avatar")["id"]
    b = _asset(client, project["id"], "Backdrop")["id"]
    c = _asset(client, project["id"], "Prop")["id"]

    # Day 1: two links of different types.
    _link(client, a, b, "derived_from", _DAY_1)
    _link(client, a, c, "variant_of", _DAY_1)
    # Day 2: one link.
    _link(client, b, c, "uses_input", _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_type"}
    assert _type_counts(body["days"][0]["by_type"]) == [
        ("derived_from", 1),
        ("variant_of", 1),
        ("uses_input", 0),
        ("related_to", 0),
        ("duplicate_of", 0),
    ]
    assert body["total"] == 2
    assert body["total_relationships"] == 3
    assert _type_counts(body["by_type"]) == [
        ("derived_from", 1),
        ("variant_of", 1),
        ("uses_input", 1),
        ("related_to", 0),
        ("duplicate_of", 0),
    ]

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/lineage/feed").json()
    assert body["total_relationships"] == feed["total"]
    assert body["newest_relationship_at"] == feed["items"][0]["created_at"]


def test_lineage_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    a = _asset(client, first, "A")["id"]
    b = _asset(client, first, "B")["id"]
    c = _asset(client, second, "C")["id"]
    d = _asset(client, second, "D")["id"]

    _link(client, a, b, "derived_from", _DAY_1)
    _link(client, c, d, "related_to", _DAY_2)

    scoped = _calendar(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_relationships"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _type_counts(body["by_type"]) == [
        ("derived_from", 1),
        ("variant_of", 0),
        ("uses_input", 0),
        ("related_to", 0),
        ("duplicate_of", 0),
    ]

    unknown = _calendar(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_lineage_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    project = _project(client)["id"]
    a = _asset(client, project, "A")["id"]
    b = _asset(client, project, "B")["id"]
    _link(client, a, b, "derived_from", _DAY_1)
    _link(client, a, b, "variant_of", _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_relationships"] == 2
    assert _type_counts(body["by_type"]) == [
        ("derived_from", 1),
        ("variant_of", 1),
        ("uses_input", 0),
        ("related_to", 0),
        ("duplicate_of", 0),
    ]
    assert body["newest_relationship_at"].startswith("2026-11-20T12:00:00")


def test_lineage_calendar_is_derived_live_and_excludes_soft_deleted_sources(client):
    _clear(client)
    project = _project(client)["id"]
    a = _asset(client, project, "A")["id"]
    b = _asset(client, project, "B")["id"]

    assert _calendar(client).json()["total_relationships"] == 0

    _link(client, a, b, "derived_from", _DAY_1)
    first = _calendar(client).json()
    assert first["total_relationships"] == 1

    # A second link on the same day increments the day count.
    _link(client, b, a, "related_to", _DAY_1)
    second = _calendar(client).json()
    assert second["total_relationships"] == 2
    assert [day["count"] for day in second["days"]] == [2]

    # Links from a soft-deleted source are excluded, matching the feed/stats.
    _soft_delete(client, a)
    third = _calendar(client).json()
    assert third["total_relationships"] == 1
    assert _type_counts(third["by_type"]) == [
        ("derived_from", 0),
        ("variant_of", 0),
        ("uses_input", 0),
        ("related_to", 1),
        ("duplicate_of", 0),
    ]

    # Removing the remaining link empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_relationships"] == 0
    assert after["days"] == []
    assert after["newest_relationship_at"] is None


def test_lineage_calendar_validation_errors(client):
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
