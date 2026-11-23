"""Authoritative lineage-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from app.storage.base import Collections

from .conftest import PREFIX
from .test_lineage_feed import _asset, _clear, _link, _project


_KEYS = {
    "counts",
    "by_type",
    "by_project",
    "recent_relationships",
    "newest_relationship_at",
    "generated_at",
}
_COUNT_KEYS = {"total_relationships", "total_linked_assets"}
_TYPE_KEYS = {"type", "count"}
_PROJECT_KEYS = {"project_id", "relationships"}
_ITEM_KEYS = {
    "id",
    "from_asset_id",
    "to_asset_id",
    "from_asset_name",
    "to_asset_name",
    "project_id",
    "project_name",
    "type",
    "created_at",
}
_TYPES = ["derived_from", "variant_of", "uses_input", "related_to", "duplicate_of"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/lineage/overview", params=params)


def test_lineage_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_relationships": 0, "total_linked_assets": 0}
    assert body["by_type"] == [{"type": kind, "count": 0} for kind in _TYPES]
    assert body["by_project"] == []
    assert body["recent_relationships"] == []
    assert body["newest_relationship_at"] is None
    assert body["generated_at"]


def test_lineage_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    project = _project(client, "Overview Project")
    a = _asset(client, project["id"], "Avatar")
    b = _asset(client, project["id"], "Backdrop")
    c = _asset(client, project["id"], "Prop")
    _link(client, a["id"], b["id"], "derived_from", age_seconds=0)  # newest
    _link(client, c["id"], a["id"], "uses_input", age_seconds=5)
    _link(client, b["id"], a["id"], "related_to", age_seconds=10)  # oldest

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/lineage/stats").json()
    feed = client.get(f"{PREFIX}/lineage/feed", params={"limit": 50}).json()

    # Whole-scope counts, breakdowns and recency agree with /lineage/stats.
    assert body["counts"] == {
        "total_relationships": stats["total_relationships"],
        "total_linked_assets": stats["total_linked_assets"],
    }
    assert body["counts"]["total_relationships"] == 3
    assert body["by_type"] == stats["by_type"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_relationship_at"] == stats["newest_relationship_at"]

    # by_type is zero-filled over the five canonical kinds and sums to the total.
    assert [row["type"] for row in body["by_type"]] == _TYPES
    assert all(set(row) == _TYPE_KEYS for row in body["by_type"])
    assert sum(row["count"] for row in body["by_type"]) == body["counts"]["total_relationships"]
    assert all(set(row) == _PROJECT_KEYS for row in body["by_project"])

    # recent_relationships is the bounded newest-first page from /lineage/feed and
    # the recency signal is whole-scope (unbounded by the page).
    assert [row["id"] for row in body["recent_relationships"]] == [
        row["id"] for row in feed["items"][:2]
    ]
    assert all(set(row) == _ITEM_KEYS for row in body["recent_relationships"])
    assert body["newest_relationship_at"] == feed["items"][0]["created_at"]


def test_lineage_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    scoped = _project(client, "Scoped")["id"]
    other = _project(client, "Other")["id"]
    sa = _asset(client, scoped, "scoped-a")
    sb = _asset(client, scoped, "scoped-b")
    oa = _asset(client, other, "other-a")
    ob = _asset(client, other, "other-b")
    _link(client, sa["id"], sb["id"], "derived_from")
    _link(client, oa["id"], ob["id"], "variant_of")
    _link(client, ob["id"], oa["id"], "related_to")

    response = _overview(client, project_id=scoped)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/lineage/stats", params={"project_id": scoped}).json()
    feed = client.get(f"{PREFIX}/lineage/feed", params={"project_id": scoped}).json()
    assert body["counts"] == {
        "total_relationships": stats["total_relationships"],
        "total_linked_assets": stats["total_linked_assets"],
    }
    assert body["by_type"] == stats["by_type"]
    assert body["by_project"] == stats["by_project"]
    assert [row["project_id"] for row in body["by_project"]] == [scoped]
    assert [row["id"] for row in body["recent_relationships"]] == [
        row["id"] for row in feed["items"]
    ]
    assert all(row["project_id"] == scoped for row in body["recent_relationships"])
    # Other project's relationships never leak into the scoped snapshot.
    assert body["counts"]["total_relationships"] == 1

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_lineage_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    a = _asset(client, project, "root")
    for idx in range(3):
        child = _asset(client, project, f"child-{idx}")
        _link(client, child["id"], a["id"], "derived_from", age_seconds=idx)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_relationships"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_relationships"] == 3
    assert sum(row["count"] for row in body["by_type"]) == 3
    # Recency is whole-scope, not just the bounded page.
    assert body["newest_relationship_at"] == body["recent_relationships"][0]["created_at"]


def test_lineage_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_relationships"] == 0
    assert first["recent_relationships"] == []

    project = _project(client, "Live")["id"]
    a = _asset(client, project, "live-a")
    b = _asset(client, project, "live-b")
    rel = _link(client, a["id"], b["id"], "variant_of")

    second = _overview(client).json()
    assert second["counts"]["total_relationships"] == 1
    assert {row["type"]: row["count"] for row in second["by_type"]}["variant_of"] == 1
    assert len(second["recent_relationships"]) == 1
    assert second["newest_relationship_at"] == second["recent_relationships"][0]["created_at"]

    client.app.state.store.delete(Collections.ASSET_RELATIONSHIPS, str(rel.id))
    after = _overview(client).json()
    assert after["counts"]["total_relationships"] == 0
    assert after["recent_relationships"] == []
    assert after["newest_relationship_at"] is None


def test_lineage_domain_overview_validation_errors(client):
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
