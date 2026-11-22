"""Authoritative project-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX
from .test_project_stats import _asset, _conversation, _job, _project

_KEYS = {
    "counts",
    "by_lifecycle",
    "recent_projects",
    "newest_project_at",
    "generated_at",
}
_COUNT_KEYS = {
    "total",
    "active",
    "archived",
    "total_assets",
    "total_conversations",
    "total_jobs",
    "average_assets_per_project",
    "average_jobs_per_project",
}
_LIFECYCLES = [
    {"lifecycle": "active", "count": 0},
    {"lifecycle": "archived", "count": 0},
]


def _overview(client, **params):
    return client.get(f"{PREFIX}/projects/overview", params=params)


def test_project_domain_overview_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total": 0,
        "active": 0,
        "archived": 0,
        "total_assets": 0,
        "total_conversations": 0,
        "total_jobs": 0,
        "average_assets_per_project": 0.0,
        "average_jobs_per_project": 0.0,
    }
    assert body["by_lifecycle"] == _LIFECYCLES
    assert body["recent_projects"] == []
    assert body["newest_project_at"] is None
    assert body["generated_at"]


def test_project_domain_overview_agrees_with_stats_and_feed(client):
    client.app.state.store.clear()
    from app.schemas.common import utcnow

    now = utcnow()
    p1 = _project(client, name="Active", created_at=now - timedelta(hours=2))
    p2 = _project(client, name="Archived", archived=True, created_at=now)

    _asset(client, p1.id)
    _asset(client, p1.id)
    _asset(client, p1.id, status="deleted")  # excluded everywhere
    _asset(client, p2.id)
    _conversation(client, p1.id)
    _job(client, p1.id)
    _job(client, p2.id)

    response = _overview(client, recent_limit=3)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/projects/stats").json()
    feed = client.get(f"{PREFIX}/projects/feed").json()

    # Whole-scope counts and breakdown agree with /projects/stats.
    assert body["counts"] == {
        "total": stats["total"],
        "active": stats["active"],
        "archived": stats["archived"],
        "total_assets": stats["total_assets"],
        "total_conversations": stats["total_conversations"],
        "total_jobs": stats["total_jobs"],
        "average_assets_per_project": stats["average_assets_per_project"],
        "average_jobs_per_project": stats["average_jobs_per_project"],
    }
    assert body["counts"] == {
        "total": 2,
        "active": 1,
        "archived": 1,
        "total_assets": 3,
        "total_conversations": 1,
        "total_jobs": 2,
        "average_assets_per_project": 1.5,
        "average_jobs_per_project": 1.0,
    }
    assert body["by_lifecycle"] == stats["by_lifecycle"]
    assert body["newest_project_at"] == stats["newest_project_at"]

    # recent_projects is the bounded newest-first page from /projects/feed.
    assert [item["project_id"] for item in body["recent_projects"]] == [
        item["project_id"] for item in feed["items"][:3]
    ]
    assert set(body["recent_projects"][0]) == set(feed["items"][0])


def test_project_domain_overview_org_scope_and_unknown_org(client):
    client.app.state.store.clear()
    org_a, org_b, org_missing = uuid4(), uuid4(), uuid4()
    a1 = _project(client, org_id=org_a, name="A1")
    a2 = _project(client, org_id=org_a, name="A2", archived=True)
    b1 = _project(client, org_id=org_b, name="B1")
    _asset(client, a1.id)
    _job(client, b1.id)

    scoped = _overview(client, org_id=org_a)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"]["total"] == 2
    assert body["counts"]["active"] == 1
    assert body["counts"]["archived"] == 1
    assert body["counts"]["total_assets"] == 1
    assert all(item["org_id"] == str(org_a) for item in body["recent_projects"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/projects/stats", params={"org_id": org_a}).json()
    assert body["by_lifecycle"] == stats["by_lifecycle"]
    assert body["counts"] == {
        "total": stats["total"],
        "active": stats["active"],
        "archived": stats["archived"],
        "total_assets": stats["total_assets"],
        "total_conversations": stats["total_conversations"],
        "total_jobs": stats["total_jobs"],
        "average_assets_per_project": stats["average_assets_per_project"],
        "average_jobs_per_project": stats["average_jobs_per_project"],
    }

    # An unknown-but-valid org yields a zero-filled snapshot (like /projects?org_id=).
    unknown = _overview(client, org_id=org_missing).json()
    assert unknown["counts"]["total"] == 0
    assert unknown["by_lifecycle"] == _LIFECYCLES
    assert unknown["recent_projects"] == []
    assert unknown["newest_project_at"] is None


def test_project_domain_overview_recent_limit_bounds_only_recent_page(client):
    client.app.state.store.clear()
    _project(client, name="One")
    _project(client, name="Two")
    _project(client, name="Three", archived=True)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_projects"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total"] == 3
    assert body["counts"]["active"] == 2
    assert body["counts"]["archived"] == 1
    assert body["by_lifecycle"] == [
        {"lifecycle": "active", "count": 2},
        {"lifecycle": "archived", "count": 1},
    ]


def test_project_domain_overview_is_derived_live_from_the_store(client):
    client.app.state.store.clear()

    first = _overview(client).json()
    assert first["counts"]["total"] == 0

    live = _project(client, name="Live")
    second = _overview(client).json()
    assert second["counts"]["total"] == 1
    assert second["counts"]["active"] == 1
    assert len(second["recent_projects"]) == 1
    assert second["recent_projects"][0]["project_id"] == str(live.id)
    assert second["newest_project_at"] == live.created_at.isoformat().replace("+00:00", "Z")

    client.app.state.store.clear()
    after = _overview(client).json()
    assert after["counts"]["total"] == 0
    assert after["recent_projects"] == []


def test_project_domain_overview_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"org_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
