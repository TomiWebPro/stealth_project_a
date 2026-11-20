"""Authoritative search-index feed endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_KINDS = ["project", "asset", "conversation"]
_KEYS = {"items", "total", "generated_at"}


def _feed(client, **params):
    return client.get(f"{PREFIX}/search/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/search/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Search Feed Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name="Hero", **extra):
    payload = {
        "project_id": project_id,
        "type": "image",
        "name": name,
        "storage": {
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 0,
            "content_type": "image/png",
        },
        **extra,
    }
    response = client.post(f"{PREFIX}/assets/register", json=payload)
    assert response.status_code == 201
    return response.json()


def _seed_conversation(client, project_id, *, conversation_id=None, updated_at=None):
    """Write a Conversation straight to the authoritative store."""
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    now = utcnow()
    conversation = Conversation(
        id=conversation_id or uuid4(),
        project_id=project_id,
        title="Seeded conversation",
        created_by=uuid4(),
        created_at=now - timedelta(hours=2),
        updated_at=updated_at or now,
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS,
        str(conversation.id),
        conversation.model_dump(mode="json"),
    )
    return conversation


def test_search_feed_empty_store(client):
    _clear(client)

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["items"] == []
    assert body["total"] == 0
    assert body["generated_at"]


def test_search_feed_derives_all_kinds_newest_first(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    a1 = _asset(client, p1, "A1")
    _asset(client, p2, "A2")
    # Soft-deleted assets are excluded, matching /search and /search/stats.
    assert client.delete(f"{PREFIX}/assets/{a1['id']}").status_code == 204

    newest = utcnow() + timedelta(days=1)
    seeded = _seed_conversation(client, p1, updated_at=newest)
    _seed_conversation(client, p2)

    body = _feed(client).json()
    assert body["total"] == 5  # 2 projects + 1 live asset + 2 conversations
    assert len(body["items"]) == 5
    assert {item["kind"] for item in body["items"]} == set(_KINDS)

    # Newest document (the deliberately future conversation) comes first.
    assert body["items"][0]["kind"] == "conversation"
    assert body["items"][0]["updated_at"] == seeded.model_dump(mode="json")["updated_at"]

    # Feed total agrees with the aggregate snapshot derived from the same stores.
    assert _stats(client).json()["total_documents"] == body["total"]

    for item in body["items"]:
        assert set(item) == {
            "kind",
            "id",
            "title",
            "subtitle",
            "project_id",
            "project_name",
            "updated_at",
        }
        assert item["project_name"]  # joined display name, never blank


def test_search_feed_kind_filter_narrows_items_and_total(client):
    _clear(client)
    p = _project(client, "P1")["id"]
    _asset(client, p, "A1")
    _asset(client, p, "A2")
    _seed_conversation(client, p)

    all_body = _feed(client).json()
    assert all_body["total"] == 4

    expected_counts = {"project": 1, "asset": 2, "conversation": 1}
    for kind in _KINDS:
        body = _feed(client, kind=kind).json()
        assert body["total"] == expected_counts[kind]
        assert len(body["items"]) == expected_counts[kind]
        assert all(item["kind"] == kind for item in body["items"])

    invalid = _feed(client, kind="unknown")
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"


def test_search_feed_project_scope(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A1")
    _asset(client, p1, "A2")
    _asset(client, p2, "B1")
    _seed_conversation(client, p1)
    _seed_conversation(client, p2)
    _seed_conversation(client, p2)

    body = _feed(client, project_id=p1).json()
    # The scoped project is itself one searchable project document.
    assert body["total"] == 4
    assert sorted(item["kind"] for item in body["items"]) == [
        "asset",
        "asset",
        "conversation",
        "project",
    ]
    assert all(item["project_id"] == p1 for item in body["items"])
    assert all(item["project_name"] == "P1" for item in body["items"])

    assert _feed(client).json()["total"] == 8  # 2 + 3 + 3


def test_search_feed_limit_bounds_page_but_not_total(client):
    _clear(client)
    p = _project(client, "P1")["id"]
    for index in range(3):
        _asset(client, p, f"A{index}")
        _seed_conversation(client, p)

    full = _feed(client).json()
    assert full["total"] == 7

    paged = _feed(client, limit=2).json()
    assert paged["total"] == 7
    assert len(paged["items"]) == 2
    assert paged["items"] == full["items"][:2]


def test_search_feed_deterministic_tie_break(client):
    _clear(client)
    p = _project(client, "P1")["id"]
    shared = utcnow() + timedelta(days=1)
    first = _seed_conversation(client, p, updated_at=shared)
    second = _seed_conversation(client, p, updated_at=shared)

    body = _feed(client, kind="conversation").json()
    ids = [item["id"] for item in body["items"]]
    expected = sorted([str(first.id), str(second.id)], reverse=True)
    assert ids == expected


def test_search_feed_orphan_project_name_fallback(client):
    """Assets/conversations pointing at a missing project keep a stable name."""
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    _clear(client)
    missing_project = uuid4()
    now = utcnow()
    orphan_asset = Asset(
        id=uuid4(),
        project_id=missing_project,
        type="image",
        name="Orphan asset",
        creator_id=uuid4(),
        storage=StorageRef(backend="local", key="Output/orphan.png", size_bytes=0, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.ASSETS,
        str(orphan_asset.id),
        orphan_asset.model_dump(mode="json"),
    )
    _seed_conversation(client, missing_project)

    body = _feed(client).json()
    assert body["total"] == 2
    assert all(item["project_name"] == "Unknown project" for item in body["items"])


def test_search_feed_unknown_and_malformed_project(client):
    _clear(client)

    missing = _feed(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]

    malformed = _feed(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]


def test_search_feed_invalid_limit(client):
    _clear(client)

    for limit in (0, 201):
        response = _feed(client, limit=limit)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_search_feed_is_derived_live_from_the_store(client):
    _clear(client)
    p = _project(client, "P1")["id"]
    before = _feed(client).json()
    assert before["total"] == 1

    asset = _asset(client, p, "New")
    after_create = _feed(client, kind="asset").json()
    assert after_create["total"] == 1
    assert after_create["items"][0]["id"] == asset["id"]

    from app.storage.base import Collections

    client.app.state.store.delete(Collections.ASSETS, asset["id"])
    assert _feed(client, kind="asset").json()["total"] == 0
