"""Authoritative asset-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX
from .test_asset_stats import _project, _seed_asset

_KEYS = {
    "counts",
    "by_type",
    "by_status",
    "recent_assets",
    "newest_asset_at",
    "generated_at",
}
_TYPES = [
    "image",
    "video",
    "audio",
    "model3d",
    "splat",
    "texture",
    "dataset",
    "lora",
    "scene",
    "resource",
]
_STATUSES = ["pending", "processing", "ready", "failed", "deleted"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/assets/overview", params=params)


def test_asset_domain_overview_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["counts"] == {"total": 0, "total_size_bytes": 0, "total_versions": 0}
    assert body["by_type"] == [{"type": t, "count": 0} for t in _TYPES]
    assert body["by_status"] == [{"status": s, "count": 0} for s in _STATUSES]
    assert body["recent_assets"] == []
    assert body["newest_asset_at"] is None
    assert body["generated_at"]


def test_asset_domain_overview_agrees_with_stats_and_feed(client):
    from app.schemas.common import utcnow

    client.app.state.store.clear()
    now = utcnow()
    project = _project(client, "Overview")["id"]
    newest = _seed_asset(client, project, type="video", size_bytes=250, version=3, created_at=now)
    _seed_asset(client, project, type="image", size_bytes=100, created_at=now - timedelta(hours=3))
    _seed_asset(
        client,
        project,
        type="lora",
        status="failed",
        size_bytes=75,
        version=2,
        created_at=now - timedelta(hours=1),
    )
    # A deleted asset (even with the newest timestamp) is excluded everywhere.
    _seed_asset(
        client,
        project,
        type="resource",
        status="deleted",
        size_bytes=999,
        version=9,
        created_at=now + timedelta(hours=1),
    )

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/assets/stats").json()
    feed = client.get(f"{PREFIX}/assets/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /assets/stats.
    assert body["counts"] == {
        "total": stats["total"],
        "total_size_bytes": stats["total_size_bytes"],
        "total_versions": stats["total_versions"],
    }
    assert body["counts"] == {"total": 3, "total_size_bytes": 425, "total_versions": 6}
    assert body["by_type"] == stats["by_type"]
    assert body["by_status"] == stats["by_status"]
    assert body["newest_asset_at"] == stats["newest_asset_at"]
    assert body["newest_asset_at"] == newest.created_at.isoformat().replace("+00:00", "Z")

    # recent_assets is the bounded newest-first page from /assets/feed.
    assert [item["asset_id"] for item in body["recent_assets"]] == [
        item["asset_id"] for item in feed["items"][:2]
    ]
    # The feed item shape is reused verbatim, not re-invented here.
    assert set(body["recent_assets"][0]) == set(feed["items"][0])


def test_asset_domain_overview_project_scope_and_unknown_project(client):
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    _seed_asset(client, first, type="video", size_bytes=250, version=3)
    _seed_asset(client, first, type="image", status="failed", size_bytes=75, version=2)
    _seed_asset(client, second, type="audio", size_bytes=40)

    scoped = _overview(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"total": 2, "total_size_bytes": 325, "total_versions": 5}
    assert body["by_type"][0] == {"type": "image", "count": 1}
    assert body["by_type"][1] == {"type": "video", "count": 1}
    assert all(item["project_id"] == first for item in body["recent_assets"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/assets/stats", params={"project_id": first}).json()
    assert body["by_type"] == stats["by_type"]
    assert body["by_status"] == stats["by_status"]
    assert body["newest_asset_at"] == stats["newest_asset_at"]

    unknown = _overview(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_asset_domain_overview_recent_limit_bounds_only_recent_page(client):
    from app.schemas.common import utcnow

    client.app.state.store.clear()
    now = utcnow()
    project = _project(client)["id"]
    _seed_asset(client, project, type="image", size_bytes=100, created_at=now - timedelta(hours=2))
    _seed_asset(client, project, type="video", size_bytes=200, created_at=now - timedelta(hours=1))

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_assets"]) == 1
    # Totals and the whole-scope breakdowns are never bounded by the page.
    assert body["counts"] == {"total": 2, "total_size_bytes": 300, "total_versions": 2}
    assert body["by_type"][0] == {"type": "image", "count": 1}
    assert body["by_type"][1] == {"type": "video", "count": 1}
    # Recency still describes the whole scope, not the bounded page.
    assert body["newest_asset_at"]


def test_asset_domain_overview_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    client.app.state.store.clear()
    project = _project(client)["id"]

    first = _overview(client).json()
    assert first["counts"]["total"] == 0

    live = _seed_asset(client, project, type="image", size_bytes=100, version=2)
    second = _overview(client).json()
    assert second["counts"]["total"] == 1
    assert len(second["recent_assets"]) == 1
    assert second["newest_asset_at"] == live.created_at.isoformat().replace("+00:00", "Z")

    # Derivation reflects status changes live: flipping the asset to deleted
    # empties the snapshot without any rebuild.
    client.app.state.store.put(
        Collections.ASSETS,
        str(live.id),
        {**live.model_dump(mode="json"), "status": "deleted"},
    )
    third = _overview(client).json()
    assert third["counts"] == {"total": 0, "total_size_bytes": 0, "total_versions": 0}
    assert third["recent_assets"] == []
    assert third["newest_asset_at"] is None

    client.app.state.store.clear()
    after = _overview(client).json()
    assert after["counts"]["total"] == 0
    assert after["recent_assets"] == []


def test_asset_domain_overview_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
