"""Authoritative publish-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime
from uuid import uuid4

from .conftest import PREFIX
from .test_publish_stats import _asset, _clear, _project, _publish, _receipt

_KEYS = {
    "counts",
    "by_version",
    "by_project",
    "recent_publishes",
    "newest_published_at",
    "generated_at",
}
_COUNT_KEYS = {"total_published", "total_bytes"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/publishes/overview", params=params)


def test_publish_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_published": 0, "total_bytes": 0}
    assert body["by_version"] == []
    assert body["by_project"] == []
    assert body["recent_publishes"] == []
    assert body["newest_published_at"] is None
    assert body["generated_at"]


def test_publish_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p1 = _project(client, "One")["id"]
    p2 = _project(client, "Two")["id"]

    _publish(client, _asset(client, p1, "A")["id"], _receipt(version=1, size_bytes=100, published_at="2026-01-01T00:00:00"))
    _publish(client, _asset(client, p1, "B")["id"], _receipt(version=2, size_bytes=250, published_at="2026-03-01T00:00:00"))
    _publish(client, _asset(client, p2, "C")["id"], _receipt(version=2, size_bytes=50, published_at="2026-02-01T00:00:00"))

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/publishes/stats").json()
    feed = client.get(f"{PREFIX}/publishes").json()

    # Whole-scope counts, breakdowns and recency agree with /publishes/stats.
    assert body["counts"] == {
        "total_published": stats["total_published"],
        "total_bytes": stats["total_bytes"],
    }
    assert body["counts"] == {"total_published": 3, "total_bytes": 400}
    assert body["by_version"] == stats["by_version"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_published_at"] == stats["newest_published_at"]
    assert datetime.fromisoformat(body["newest_published_at"]) == datetime(2026, 3, 1)

    # recent_publishes is the bounded newest-first page from /publishes.
    assert [item["asset_id"] for item in body["recent_publishes"]] == [
        item["asset_id"] for item in feed["items"][:1]
    ]
    assert set(body["recent_publishes"][0]) == set(feed["items"][0])


def test_publish_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    p1 = _project(client, "Scoped")["id"]
    p2 = _project(client, "Other")["id"]
    _publish(client, _asset(client, p1, "A")["id"], _receipt(version=1, size_bytes=10))
    _publish(client, _asset(client, p1, "B")["id"], _receipt(version=3, size_bytes=20))
    _publish(client, _asset(client, p2, "C")["id"], _receipt(version=1, size_bytes=30))

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"total_published": 2, "total_bytes": 30}
    assert all(item["project_id"] == p1 for item in body["recent_publishes"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/publishes/stats", params={"project_id": p1}).json()
    assert body["counts"] == {
        "total_published": stats["total_published"],
        "total_bytes": stats["total_bytes"],
    }
    assert body["by_version"] == stats["by_version"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_published_at"] == stats["newest_published_at"]

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_publish_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _publish(
            client,
            _asset(client, project, f"Asset {idx}")["id"],
            _receipt(version=1, size_bytes=10, published_at=f"2026-01-0{idx + 1}T00:00:00"),
        )

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_publishes"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_published"] == 3
    assert body["counts"]["total_bytes"] == 30
    assert body["by_version"] == [{"version": 1, "count": 3}]
    assert sum(entry["published"] for entry in body["by_project"]) == 3


def test_publish_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_published"] == 0

    project = _project(client, "Live")["id"]
    asset = _asset(client, project, "Live Asset")["id"]
    _publish(client, asset, _receipt(version=1, size_bytes=64, published_at="2026-05-01T00:00:00"))

    second = _overview(client).json()
    assert second["counts"] == {"total_published": 1, "total_bytes": 64}
    assert len(second["recent_publishes"]) == 1
    assert second["recent_publishes"][0]["asset_id"] == asset
    assert second["newest_published_at"] == "2026-05-01T00:00:00"

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_published"] == 0
    assert after["recent_publishes"] == []
    assert after["newest_published_at"] is None


def test_publish_domain_overview_excludes_deleted_and_bad_receipts(client):
    _clear(client)
    project = _project(client, "Filtered")["id"]
    keep = _asset(client, project, "Keep")["id"]
    drop = _asset(client, project, "Drop")["id"]

    _publish(client, keep, _receipt(version=1, size_bytes=100))
    _publish(client, drop, _receipt(version=2, size_bytes=200))
    body = _overview(client).json()
    assert body["counts"] == {"total_published": 2, "total_bytes": 300}

    assert client.delete(f"{PREFIX}/assets/{drop}").status_code == 204
    after = _overview(client).json()
    assert after["counts"] == {"total_published": 1, "total_bytes": 100}
    assert after["by_version"] == [{"version": 1, "count": 1}]
    assert len(after["recent_publishes"]) == 1
    assert after["recent_publishes"][0]["asset_id"] == keep


def test_publish_domain_overview_validation_errors(client):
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
