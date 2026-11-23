"""Authoritative search-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX
from .test_search_stats import _asset, _clear, _project, _seed_conversation

_KEYS = {
    "counts",
    "by_kind",
    "recent_documents",
    "newest_document_at",
    "generated_at",
}
_COUNT_KEYS = {"total_documents"}
_KINDS = ["project", "asset", "conversation"]
_ITEM_KEYS = {"kind", "id", "title", "subtitle", "project_id", "project_name", "updated_at"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/search/overview", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/search/stats", params=params).json()


def _feed(client, **params):
    return client.get(f"{PREFIX}/search/feed", params=params).json()


def test_search_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _asset(client, p1, "A1")
    _asset(client, p2, "A2")
    _seed_conversation(client, p1)

    response = _overview(client, recent_limit=3)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS

    stats = _stats(client)
    feed = _feed(client, limit=50)
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert body["by_kind"] == stats["by_kind"]
    assert body["newest_document_at"] == stats["newest_document_at"]

    # recent_documents is the bounded deterministic page from /search/feed.
    assert [row["id"] for row in body["recent_documents"]] == [
        row["id"] for row in feed["items"][:3]
    ]
    assert all(set(row) == _ITEM_KEYS for row in body["recent_documents"])

    # Whole-scope counts are never bounded by the page and agree with both views.
    assert body["counts"]["total_documents"] == stats["total_documents"] == feed["total"]
    assert sum(bucket["count"] for bucket in body["by_kind"]) == feed["total"]


def test_search_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)
    body = _overview(client).json()

    assert body["counts"] == {"total_documents": 0}
    assert [entry["kind"] for entry in body["by_kind"]] == _KINDS
    assert all(entry["count"] == 0 for entry in body["by_kind"])
    assert body["recent_documents"] == []
    assert body["newest_document_at"] is None
    assert body["generated_at"]


def test_search_domain_overview_project_scope_narrows_both_views(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A1")
    _asset(client, p1, "A2")
    _asset(client, p2, "B1")
    _seed_conversation(client, p1)
    _seed_conversation(client, p2)
    _seed_conversation(client, p2)

    scoped = _overview(client, project_id=p1, recent_limit=50).json()
    scoped_stats = _stats(client, project_id=p1)
    scoped_feed = _feed(client, project_id=p1, limit=50)
    assert scoped["counts"] == {key: scoped_stats[key] for key in _COUNT_KEYS}
    assert scoped["counts"] == {"total_documents": 4}  # 1 project + 2 assets + 1 convo
    assert scoped["by_kind"] == scoped_stats["by_kind"]
    assert [row["id"] for row in scoped["recent_documents"]] == [
        row["id"] for row in scoped_feed["items"]
    ]
    assert all(row["project_id"] == p1 for row in scoped["recent_documents"])
    assert scoped["newest_document_at"] == scoped_stats["newest_document_at"]

    other = _overview(client, project_id=p2).json()
    assert other["counts"] == {"total_documents": 4}  # 1 project + 1 asset + 2 convos

    global_body = _overview(client).json()
    assert global_body["counts"] == {"total_documents": 8}  # 2 + 3 + 3


def test_search_domain_overview_recent_limit_bounds_only_the_page(client):
    _clear(client)
    p = _project(client)["id"]
    _asset(client, p, "A")
    _asset(client, p, "B")
    _asset(client, p, "C")

    stats = _stats(client)
    full = _overview(client, recent_limit=50).json()
    page = _overview(client, recent_limit=1).json()

    assert len(page["recent_documents"]) == 1
    assert page["recent_documents"] == full["recent_documents"][:1]
    # Totals, breakdowns and recency stay whole-scope.
    assert page["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert page["counts"] == full["counts"]
    assert page["by_kind"] == full["by_kind"]
    assert page["newest_document_at"] == full["newest_document_at"]


def test_search_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    p = _project(client)["id"]
    before = _overview(client).json()
    assert before["counts"] == {"total_documents": 1}

    asset = _asset(client, p, "New")
    after_create = _overview(client).json()
    assert after_create["counts"] == {"total_documents": 2}
    assert [row["id"] for row in after_create["recent_documents"]] == [asset["id"], p]
    assert after_create["by_kind"][1] == {"kind": "asset", "count": 1}

    # A soft-deleted asset drops out of every view, matching /search and /stats.
    assert client.delete(f"{PREFIX}/assets/{asset['id']}").status_code == 204
    after_delete = _overview(client).json()
    assert after_delete["counts"] == {"total_documents": 1}
    assert [row["id"] for row in after_delete["recent_documents"]] == [p]
    assert after_delete["by_kind"][1] == {"kind": "asset", "count": 0}


def test_search_domain_overview_literal_route_wins_over_nested_detail(client):
    _clear(client)
    p = _project(client, "P1")["id"]

    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The nested single-document route still resolves a real project id.
    detail = client.get(f"{PREFIX}/search/project/{p}/overview")
    assert detail.status_code == 200
    assert "counts" in detail.json()


def test_search_domain_overview_newest_recency_matches_newest_document(client):
    _clear(client)
    p = _project(client)["id"]
    future = utcnow() + timedelta(days=1)
    seeded = _seed_conversation(client, p, updated_at=future)

    body = _overview(client).json()
    assert body["newest_document_at"] == seeded.model_dump(mode="json")["updated_at"]
    assert body["recent_documents"][0]["id"] == str(seeded.id)


def test_search_domain_overview_validation_errors(client):
    _clear(client)
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]

    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
        {"project_id": uuid4(), "recent_limit": 0},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
