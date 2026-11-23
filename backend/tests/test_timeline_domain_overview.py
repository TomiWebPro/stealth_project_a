"""Authoritative timeline-domain overview endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_timeline import (
    _clear,
    _seed_asset,
    _seed_everything,
    _seed_project,
)

_KINDS = ["project", "asset", "job", "conversation", "message", "comment", "upload"]
_KEYS = {
    "counts",
    "by_kind",
    "by_project",
    "recent_entries",
    "newest_entry_at",
    "generated_at",
}
_COUNT_KEYS = {"total_entries", "total_projects"}
_ENTRY_KEYS = {"kind", "id", "project_id", "occurred_at", "label", "detail", "tone"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/timeline/overview", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/timeline/stats", params=params).json()


def _feed(client, **params):
    return client.get(f"{PREFIX}/timeline", params=params).json()


def test_timeline_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_entries": 0, "total_projects": 0}
    assert body["by_kind"] == [{"kind": kind, "count": 0} for kind in _KINDS]
    assert body["by_project"] == []
    assert body["recent_entries"] == []
    assert body["newest_entry_at"] is None
    assert body["generated_at"]


def test_timeline_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    project_id = _seed_everything(client)

    response = _overview(client, recent_limit=3)
    assert response.status_code == 200
    body = response.json()
    stats = _stats(client)
    feed = _feed(client, limit=100)

    assert body["counts"] == {
        "total_entries": stats["total_entries"],
        "total_projects": stats["total_projects"],
    }
    assert body["by_kind"] == stats["by_kind"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_entry_at"] == stats["newest_entry_at"]

    # recent_entries is the bounded deterministic page from /timeline.
    assert body["recent_entries"] == feed["items"][:3]
    assert all(set(row) == _ENTRY_KEYS for row in body["recent_entries"])
    # Whole-scope counts/breakdowns are never bounded by the page.
    assert body["counts"]["total_entries"] == feed["total"] == 7
    assert sum(row["count"] for row in body["by_kind"]) == 7
    assert sum(row["entries"] for row in body["by_project"]) == 7
    assert all(row["project_id"] == str(project_id) for row in body["by_project"])


def test_timeline_domain_overview_project_scope_unknown_and_malformed(client):
    _clear(client)
    target = _seed_everything(client)
    other = _seed_everything(client)

    scoped = _overview(client, project_id=target)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"total_entries": 7, "total_projects": 1}
    assert body["by_project"] == [{"project_id": str(target), "entries": 7}]
    assert all(row["project_id"] == str(target) for row in body["recent_entries"])
    assert body["counts"] == {
        "total_entries": _stats(client, project_id=target)["total_entries"],
        "total_projects": _stats(client, project_id=target)["total_projects"],
    }

    # Unknown-but-well-formed project uses the shared 404 envelope.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]

    malformed = _overview(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]

    # Unscoped snapshot spans every project.
    assert _overview(client).json()["counts"]["total_projects"] == 2
    assert str(target) != str(other)


def test_timeline_domain_overview_kind_narrows_only_the_page(client):
    _clear(client)
    _seed_everything(client)

    assets = _overview(client, kind="asset").json()
    assert assets["counts"] == {"total_entries": 7, "total_projects": 1}
    assert assets["by_kind"] == _stats(client)["by_kind"]  # whole scope, not narrowed
    assert len(assets["recent_entries"]) == 1  # one of each kind is seeded
    assert {row["kind"] for row in assets["recent_entries"]} == {"asset"}
    assert assets["recent_entries"] == _feed(client, kind="asset", limit=100)["items"]
    assert assets["newest_entry_at"] == _stats(client)["newest_entry_at"]

    comments = _overview(client, kind="comment").json()
    assert comments["counts"] == assets["counts"]
    assert {row["kind"] for row in comments["recent_entries"]} == {"comment"}


def test_timeline_domain_overview_recent_limit_bounds_only_the_page(client):
    _clear(client)
    project_id = _seed_everything(client)
    for _ in range(3):
        _seed_asset(client, project_id)

    stats = _stats(client)
    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_entries"]) == 1
    assert body["counts"]["total_entries"] == stats["total_entries"] == 10
    assert sum(row["count"] for row in body["by_kind"]) == 10
    assert sum(row["entries"] for row in body["by_project"]) == 10


def test_timeline_domain_overview_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    first = _overview(client).json()
    assert first["counts"]["total_entries"] == 0
    assert first["recent_entries"] == []
    assert first["newest_entry_at"] is None

    project = _seed_project(client, uuid4())
    second = _overview(client).json()
    assert second["counts"] == {"total_entries": 1, "total_projects": 1}
    assert second["newest_entry_at"] is not None
    assert len(second["recent_entries"]) == 1

    asset = _seed_asset(client, project.id)
    third = _overview(client).json()
    assert third["counts"]["total_entries"] == 2
    assert {row["kind"] for row in third["recent_entries"]} == {"project", "asset"}

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    after = _overview(client).json()
    assert after["counts"]["total_entries"] == 1
    client.app.state.store.clear()
    empty = _overview(client).json()
    assert empty["counts"]["total_entries"] == 0
    assert empty["newest_entry_at"] is None


def test_timeline_domain_overview_literal_route_resolves(client):
    _clear(client)
    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS


def test_timeline_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"kind": "not-a-kind"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
