"""Authoritative single search-document overview endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_OVERVIEW_KEYS = {
    "kind",
    "id",
    "title",
    "subtitle",
    "project_id",
    "project_name",
    "updated_at",
    "counts",
    "recent_documents",
    "generated_at",
}
_COUNT_KEYS = {"project_documents", "workspace_documents", "by_kind"}
_ITEM_KEYS = {
    "kind",
    "id",
    "title",
    "subtitle",
    "project_id",
    "project_name",
    "updated_at",
}


def _overview(client, kind, document_id, **params):
    return client.get(f"{PREFIX}/search/{kind}/{document_id}/overview", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/search/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/search/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Search Overview Project"):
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


def test_search_overview_of_project(client):
    _clear(client)
    project = _project(client, "P1")
    _asset(client, project["id"], "A1")
    _seed_conversation(client, project["id"])

    response = _overview(client, "project", project["id"])
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _OVERVIEW_KEYS
    assert body["kind"] == "project"
    assert body["id"] == project["id"]
    assert body["title"] == "P1"
    assert body["project_id"] == project["id"]
    assert body["project_name"] == "P1"
    assert body["updated_at"]
    assert body["generated_at"]

    # A project document is its own project scope: itself + its assets/talks.
    counts = body["counts"]
    assert set(counts) == _COUNT_KEYS
    assert counts["project_documents"] == 3
    assert counts["workspace_documents"] == 3
    buckets = {bucket["kind"]: bucket["count"] for bucket in counts["by_kind"]}
    assert buckets == {"project": 1, "asset": 1, "conversation": 1}
    assert sum(buckets.values()) == counts["project_documents"]

    # Counts agree with the stats/feed derivation over the same stores.
    assert counts["project_documents"] == _stats(
        client, project_id=project["id"]
    ).json()["total_documents"]
    assert counts["workspace_documents"] == _stats(client).json()["total_documents"]
    assert counts["workspace_documents"] == _feed(client).json()["total"]

    assert len(body["recent_documents"]) == 3
    assert all(set(item) == _ITEM_KEYS for item in body["recent_documents"])
    assert all(item["project_id"] == project["id"] for item in body["recent_documents"])


def test_search_overview_of_asset(client):
    _clear(client)
    project = _project(client, "P1")
    asset = _asset(client, project["id"], "A1")
    _asset(client, project["id"], "A2")
    _seed_conversation(client, project["id"])

    body = _overview(client, "asset", asset["id"]).json()
    assert body["kind"] == "asset"
    assert body["id"] == asset["id"]
    assert body["title"] == "A1"
    assert body["subtitle"] == "image"  # asset type
    assert body["project_id"] == project["id"]
    assert body["project_name"] == "P1"
    assert body["counts"]["project_documents"] == 4  # project + 2 assets + talk
    assert body["counts"]["workspace_documents"] == 4


def test_search_overview_of_conversation(client):
    _clear(client)
    project = _project(client, "P1")
    conversation = _seed_conversation(client, project["id"])

    body = _overview(client, "conversation", conversation.id).json()
    assert body["kind"] == "conversation"
    assert body["id"] == str(conversation.id)
    assert body["title"] == "Seeded conversation"
    assert body["subtitle"] is None
    assert body["project_id"] == project["id"]
    assert body["project_name"] == "P1"
    assert body["counts"]["project_documents"] == 2  # project + conversation


def test_search_overview_recent_limit_bounds_page_but_not_counts(client):
    _clear(client)
    project = _project(client, "P1")
    for index in range(3):
        _asset(client, project["id"], f"A{index}")
        _seed_conversation(client, project["id"])

    full = _overview(client, "project", project["id"]).json()
    assert full["counts"]["project_documents"] == 7  # 1 + 3 + 3
    assert len(full["recent_documents"]) == 5  # default page size

    paged = _overview(client, "project", project["id"], recent_limit=2).json()
    assert paged["counts"] == full["counts"]  # counts never bounded
    assert len(paged["recent_documents"]) == 2
    assert paged["recent_documents"] == full["recent_documents"][:2]


def test_search_overview_deterministic_sibling_order(client):
    _clear(client)
    project = _project(client, "P1")
    shared = utcnow() + timedelta(days=1)
    first = _seed_conversation(client, project["id"], updated_at=shared)
    second = _seed_conversation(client, project["id"], updated_at=shared)

    body = _overview(client, "conversation", first.id).json()
    conversations = [item["id"] for item in body["recent_documents"] if item["kind"] == "conversation"]
    assert conversations == sorted([str(first.id), str(second.id)], reverse=True)


def test_search_overview_orphan_project_name_fallback(client):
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
        storage=StorageRef(
            backend="local",
            key="Output/orphan.png",
            size_bytes=0,
            content_type="image/png",
        ),
        created_at=now,
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.ASSETS,
        str(orphan_asset.id),
        orphan_asset.model_dump(mode="json"),
    )
    _seed_conversation(client, missing_project)

    body = _overview(client, "asset", orphan_asset.id).json()
    assert body["project_name"] == "Unknown project"
    assert body["counts"]["project_documents"] == 2  # orphan asset + its talk
    assert all(item["project_name"] == "Unknown project" for item in body["recent_documents"])


def test_search_overview_soft_deleted_asset_is_not_found(client):
    _clear(client)
    project = _project(client, "P1")
    asset = _asset(client, project["id"], "A1")

    assert client.delete(f"{PREFIX}/assets/{asset['id']}").status_code == 204
    response = _overview(client, "asset", asset["id"])
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "search_document_not_found"


def test_search_overview_unknown_document(client):
    _clear(client)

    response = _overview(client, "asset", uuid4())
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "search_document_not_found"
    assert response.headers["X-Request-ID"]


def test_search_overview_malformed_path_and_limit(client):
    _clear(client)
    project = _project(client, "P1")

    bad_kind = _overview(client, "unknown", project["id"])
    assert bad_kind.status_code == 422
    assert bad_kind.json()["error"]["code"] == "validation_error"

    bad_id = _overview(client, "project", "not-a-uuid")
    assert bad_id.status_code == 422
    assert bad_id.json()["error"]["code"] == "validation_error"
    assert bad_id.json()["error"]["request_id"] == bad_id.headers["X-Request-ID"]

    for limit in (0, 51):
        response = _overview(client, "project", project["id"], recent_limit=limit)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_search_overview_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client, "P1")

    before = _overview(client, "project", project["id"]).json()
    assert before["counts"]["project_documents"] == 1

    asset = _asset(client, project["id"], "New")
    after_create = _overview(client, "asset", asset["id"]).json()
    assert after_create["title"] == "New"
    assert _overview(client, "project", project["id"]).json()["counts"]["project_documents"] == 2

    from app.storage.base import Collections

    client.app.state.store.delete(Collections.ASSETS, asset["id"])
    assert _overview(client, "asset", asset["id"]).status_code == 404
    assert _overview(client, "project", project["id"]).json()["counts"]["project_documents"] == 1
