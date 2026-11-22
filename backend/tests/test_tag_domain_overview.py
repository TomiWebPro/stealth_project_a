"""Authoritative tag-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_tag_feed import _asset, _clear, _facets, _project


_KEYS = {
    "counts",
    "by_project",
    "recent_tags",
    "most_used_tag",
    "newest_tag_at",
    "generated_at",
}
_COUNT_KEYS = {"total_tags", "tagged_assets", "total_assignments", "most_used_count"}
_ITEM_KEYS = {"tag", "asset_count", "project_count", "newest_asset_at"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/tags/overview", params=params)


def test_tag_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_tags": 0,
        "tagged_assets": 0,
        "total_assignments": 0,
        "most_used_count": 0,
    }
    assert body["by_project"] == []
    assert body["recent_tags"] == []
    assert body["most_used_tag"] is None
    assert body["newest_tag_at"] is None
    assert body["generated_at"]


def test_tag_domain_overview_agrees_with_stats_feed_and_index(client):
    _clear(client)
    p1 = _project(client, "One")["id"]
    p2 = _project(client, "Two")["id"]

    _asset(client, p1, "a", tags=["hero", "approved", "hero"])
    _asset(client, p1, "b", tags=["hero", "concept"])
    _asset(client, p1, "untagged", tags=[])
    _asset(client, p2, "c", tags=["villain"])

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/tags/stats").json()
    feed = client.get(f"{PREFIX}/tags/feed").json()
    index = _facets(client)

    # Whole-scope counts, breakdown and most-used tag agree with /tags/stats.
    assert body["counts"] == {
        "total_tags": stats["total_tags"],
        "tagged_assets": stats["tagged_assets"],
        "total_assignments": stats["total_assignments"],
        "most_used_count": stats["most_used_count"],
    }
    assert body["counts"] == {
        "total_tags": 4,  # hero, approved, concept, villain
        "tagged_assets": 3,  # a, b, c (untagged excluded)
        "total_assignments": 5,  # a:2, b:2, c:1 (dupe hero counted once)
        "most_used_count": 2,
    }
    assert body["most_used_tag"] == stats["most_used_tag"] == "hero"
    assert body["by_project"] == stats["by_project"]
    assert [entry["project_id"] for entry in body["by_project"]] == [p1, p2]

    # And with the facet index it aggregates (no second index to drift).
    assert index["total"] == body["counts"]["total_tags"]
    assert sum(facet["count"] for facet in index["tags"]) == body["counts"]["total_assignments"]

    # recent_tags is the bounded newest-first page from /tags/feed, and the
    # whole-scope recency signal is the newest feed row (unbounded by the page).
    assert [item["tag"] for item in body["recent_tags"]] == [
        item["tag"] for item in feed["items"][:1]
    ]
    assert set(body["recent_tags"][0]) == _ITEM_KEYS
    assert body["newest_tag_at"] == feed["items"][0]["newest_asset_at"]


def test_tag_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    p1 = _project(client, "Scoped")["id"]
    p2 = _project(client, "Other")["id"]
    _asset(client, p1, "a", tags=["scoped", "shared"])
    _asset(client, p1, "b", tags=["scoped"])
    _asset(client, p2, "c", tags=["other"])

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {
        "total_tags": 2,  # scoped, shared
        "tagged_assets": 2,
        "total_assignments": 3,
        "most_used_count": 2,
    }
    assert body["most_used_tag"] == "scoped"
    assert all(
        entry["project_id"] == p1 for entry in body["by_project"]
    )
    assert all(item["project_count"] == 1 for item in body["recent_tags"])

    # The scoped snapshot agrees with the scoped stats/feed.
    stats = client.get(f"{PREFIX}/tags/stats", params={"project_id": p1}).json()
    feed = client.get(f"{PREFIX}/tags/feed", params={"project_id": p1}).json()
    assert body["by_project"] == stats["by_project"]
    assert body["newest_tag_at"] == feed["items"][0]["newest_asset_at"]

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_tag_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _asset(client, project, f"asset-{idx}", tags=[f"tag-{idx}"])

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_tags"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_tags"] == 3
    assert body["counts"]["tagged_assets"] == 3
    assert body["counts"]["total_assignments"] == 3
    assert sum(entry["assignments"] for entry in body["by_project"]) == 3
    # Recency is whole-scope, not just the bounded page.
    assert body["newest_tag_at"] == body["recent_tags"][0]["newest_asset_at"]


def test_tag_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_tags"] == 0

    project = _project(client, "Live")["id"]
    _asset(client, project, "live", tags=["fresh"])

    second = _overview(client).json()
    assert second["counts"] == {
        "total_tags": 1,
        "tagged_assets": 1,
        "total_assignments": 1,
        "most_used_count": 1,
    }
    assert second["most_used_tag"] == "fresh"
    assert len(second["recent_tags"]) == 1
    assert second["recent_tags"][0]["tag"] == "fresh"
    assert second["newest_tag_at"] == second["recent_tags"][0]["newest_asset_at"]

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_tags"] == 0
    assert after["recent_tags"] == []
    assert after["most_used_tag"] is None
    assert after["newest_tag_at"] is None


def test_tag_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
