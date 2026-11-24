"""Authoritative workspace search-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_KINDS = ("project", "asset", "conversation")
_KEYS = {"documents", "total", "by_kind", "generated_at"}
_ROW_KEYS = {
    "kind",
    "id",
    "title",
    "subtitle",
    "project_id",
    "project_name",
    "updated_at",
    "counts",
}
_COUNT_KEYS = {"project_documents", "workspace_documents", "by_kind"}
_KIND_KEYS = {"kind", "count"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/search", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/search/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/search/stats", params=params)


def _overview(client, kind, document_id):
    return client.get(f"{PREFIX}/search/{kind}/{document_id}/overview")


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Workspace Search Project"):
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


def _conversation(client, project_id, *, updated_at=None):
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    now = utcnow()
    conversation = Conversation(
        id=uuid4(),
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


def _row(body, kind, document_id):
    return next(
        row
        for row in body["documents"]
        if row["kind"] == kind and row["id"] == str(document_id)
    )


def test_workspace_search_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["documents"] == []
    assert body["total"] == 0
    assert [(bucket["kind"], bucket["count"]) for bucket in body["by_kind"]] == [
        (kind, 0) for kind in _KINDS
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_search_shape_total_and_breakdowns_agree(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    asset = _asset(client, p1, "A1")
    _asset(client, p2, "A2")
    # A soft-deleted asset is excluded exactly as /search and /search/feed do.
    assert client.delete(f"{PREFIX}/assets/{asset['id']}").status_code == 204
    _conversation(client, p1)
    _conversation(client, p2)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    feed = _feed(client, limit=200).json()
    stats = _stats(client).json()

    assert set(body) == _KEYS
    assert body["total"] == feed["total"] == stats["total_documents"] == 5
    assert len(body["documents"]) == min(body["total"], 20)
    for row in body["documents"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
    for bucket in body["by_kind"]:
        assert set(bucket) == _KIND_KEYS
    assert body["by_kind"] == stats["by_kind"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_search_rows_agree_with_single_document_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "Hero")

    body = _board(client, kind="asset").json()
    row = _row(body, "asset", asset["id"])
    overview = _overview(client, "asset", asset["id"]).json()
    assert overview["title"] == "Hero"
    for key in (
        "kind",
        "id",
        "title",
        "subtitle",
        "project_id",
        "project_name",
        "updated_at",
        "counts",
    ):
        assert row[key] == overview[key], key


def test_workspace_search_deterministic_newest_first_with_unique_rows(client):
    _clear(client)
    project = _project(client)
    base = utcnow()
    conversations = [
        _conversation(client, project["id"], updated_at=base + timedelta(seconds=i))
        for i in range(3)
    ]

    body = _board(client, kind="conversation").json()
    order = [(row["updated_at"], row["kind"], row["id"]) for row in body["documents"]]
    assert order == sorted(order, reverse=True)
    keys = [(row["kind"], row["id"]) for row in body["documents"]]
    assert len(keys) == len(set(keys)) == body["total"] == 3
    assert [row["id"] for row in body["documents"]] == [
        str(conversation.id) for conversation in reversed(conversations)
    ]


def test_workspace_search_project_scope_narrows_rows_total_and_breakdowns(client):
    _clear(client)
    p1 = _project(client, "Alpha")["id"]
    p2 = _project(client, "Beta")["id"]
    _asset(client, p1, "A1")
    _asset(client, p2, "A2")
    _conversation(client, p2)

    full = _board(client).json()

    scoped = _board(client, project_id=str(p2)).json()
    feed = _feed(client, project_id=str(p2), limit=200).json()
    stats = _stats(client, project_id=str(p2)).json()
    assert full["total"] == 5
    assert scoped["total"] == feed["total"] == stats["total_documents"] == 3
    assert {(row["kind"], row["id"]) for row in scoped["documents"]} == {
        (item["kind"], item["id"]) for item in feed["items"]
    }
    assert all(row["project_id"] == str(p2) for row in scoped["documents"])
    assert scoped["by_kind"] == stats["by_kind"]


def test_workspace_search_kind_narrows_rows_and_total_only(client):
    _clear(client)
    project = _project(client)["id"]
    _asset(client, project, "A1")
    _asset(client, project, "A2")
    _conversation(client, project)

    full = _board(client).json()
    assets = _board(client, kind="asset").json()
    stats = _stats(client, project_id=str(project)).json()

    assert full["total"] == 4  # 1 project + 2 assets + 1 conversation
    assert assets["total"] == 2
    assert all(row["kind"] == "asset" for row in assets["documents"])
    assert [row["id"] for row in assets["documents"]] == [
        row["id"] for row in full["documents"] if row["kind"] == "asset"
    ]
    # by_kind still describes the whole project scope, matching /search/stats.
    assert assets["by_kind"] == full["by_kind"] == stats["by_kind"]


def test_workspace_search_unknown_project_uses_shared_404(client):
    _clear(client)
    project = _project(client)
    _asset(client, project["id"], "A1")

    response = _board(client, project_id=str(uuid4()))
    assert response.status_code == 404, response.text
    assert set(response.json()) == {"error"}
    error = response.json()["error"]
    assert error["code"]
    assert error["message"]
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_workspace_search_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client)
    for i in range(3):
        _asset(client, project["id"], f"A{i}")

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["documents"]) == 2
    assert page["documents"] == full["documents"][:2]
    assert page["by_kind"] == full["by_kind"]


def test_workspace_search_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)
    assert _board(client).json()["total"] == 1  # the project itself

    asset = _asset(client, project["id"], "Hero")
    body = _board(client).json()
    assert body["total"] == 2
    assert _row(body, "asset", asset["id"])["title"] == "Hero"

    assert client.delete(f"{PREFIX}/assets/{asset['id']}").status_code == 204
    body = _board(client).json()
    assert body["total"] == 1
    assert [row["kind"] for row in body["documents"]] == ["project"]


def test_workspace_search_invalid_inputs_use_shared_422(client):
    _clear(client)
    for params in (
        {"limit": "many"},
        {"project_id": "not-a-uuid"},
        {"kind": "not-a-kind"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422, response.text
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
