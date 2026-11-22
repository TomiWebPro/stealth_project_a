"""Authoritative version-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_version_stats import _asset, _clear, _project, _version

_KEYS = {
    "counts",
    "by_version",
    "by_project",
    "recent_versions",
    "newest_version_at",
    "generated_at",
}
_COUNT_KEYS = {"total_versions", "total_assets", "revisions"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/versions/overview", params=params)


def test_version_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_versions": 0, "total_assets": 0, "revisions": 0}
    assert body["by_version"] == []
    assert body["by_project"] == []
    assert body["recent_versions"] == []
    assert body["newest_version_at"] is None
    assert body["generated_at"]


def test_version_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p1 = _project(client, "One")["id"]
    p2 = _project(client, "Two")["id"]

    a1 = _asset(client, p1, "A")["id"]
    _version(client, a1)  # v2
    _asset(client, p1, "B")  # v1 only
    a3 = _asset(client, p2, "C")["id"]
    _version(client, a3)  # v2

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/versions/stats").json()
    feed = client.get(f"{PREFIX}/versions/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /versions/stats.
    assert body["counts"] == {
        "total_versions": stats["total_versions"],
        "total_assets": stats["total_assets"],
        "revisions": stats["revisions"],
    }
    assert body["counts"] == {"total_versions": 5, "total_assets": 3, "revisions": 2}
    assert body["by_version"] == stats["by_version"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_version_at"] == stats["newest_version_at"]

    # recent_versions is the bounded newest-first page from /versions/feed.
    assert [item["asset_id"] for item in body["recent_versions"]] == [
        item["asset_id"] for item in feed["items"][:1]
    ]
    assert set(body["recent_versions"][0]) == set(feed["items"][0])


def test_version_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    p1 = _project(client, "Scoped")["id"]
    p2 = _project(client, "Other")["id"]
    a1 = _asset(client, p1, "A")["id"]
    _version(client, a1)
    _asset(client, p2, "B")

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"total_versions": 2, "total_assets": 1, "revisions": 1}
    assert all(item["project_id"] == p1 for item in body["recent_versions"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/versions/stats", params={"project_id": p1}).json()
    assert body["counts"] == {
        "total_versions": stats["total_versions"],
        "total_assets": stats["total_assets"],
        "revisions": stats["revisions"],
    }
    assert body["by_version"] == stats["by_version"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_version_at"] == stats["newest_version_at"]

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_version_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _asset(client, project, f"Asset {idx}")

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_versions"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_versions"] == 3
    assert body["counts"]["total_assets"] == 3
    assert body["counts"]["revisions"] == 0
    assert body["by_version"] == [{"version": 1, "count": 3}]
    assert sum(entry["versions"] for entry in body["by_project"]) == 3


def test_version_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_versions"] == 0

    project = _project(client, "Live")["id"]
    asset = _asset(client, project, "Live Asset")["id"]
    _version(client, asset)

    second = _overview(client).json()
    assert second["counts"] == {"total_versions": 2, "total_assets": 1, "revisions": 1}
    assert len(second["recent_versions"]) == 2
    assert second["recent_versions"][0]["asset_id"] == asset
    assert second["recent_versions"][0]["version"] == 2

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_versions"] == 0
    assert after["recent_versions"] == []
    assert after["newest_version_at"] is None


def test_version_domain_overview_excludes_deleted_assets(client):
    _clear(client)
    project = _project(client, "Filtered")["id"]
    keep = _asset(client, project, "Keep")["id"]
    drop = _asset(client, project, "Drop")["id"]
    _version(client, keep)
    _version(client, drop)
    body = _overview(client).json()
    assert body["counts"]["total_versions"] == 4

    assert client.delete(f"{PREFIX}/assets/{drop}").status_code == 204
    after = _overview(client).json()
    assert after["counts"] == {"total_versions": 2, "total_assets": 1, "revisions": 1}
    assert after["by_version"] == [{"version": 1, "count": 1}, {"version": 2, "count": 1}]
    assert len(after["recent_versions"]) == 2
    assert all(item["asset_id"] == keep for item in after["recent_versions"])


def test_version_domain_overview_validation_errors(client):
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
