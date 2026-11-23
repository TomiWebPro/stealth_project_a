"""Authoritative organization-domain overview endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX
from .test_organization_feed import _seed_project
from .test_organization_stats import (
    _ROLES,
    _clear,
    _seed_member,
    _seed_org,
    _seed_user,
)


_KEYS = {
    "counts",
    "by_role",
    "by_organization",
    "recent_organizations",
    "newest_org_at",
    "generated_at",
}
_COUNT_KEYS = {
    "total_organizations",
    "total_members",
    "total_users",
    "average_members_per_org",
}
_ITEM_KEYS = {
    "org_id",
    "name",
    "slug",
    "member_count",
    "project_count",
    "created_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/orgs/overview", params=params)


def test_organization_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_organizations": 0,
        "total_members": 0,
        "total_users": 0,
        "average_members_per_org": 0.0,
    }
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["recent_organizations"] == []
    assert body["newest_org_at"] is None
    assert body["generated_at"]


def test_organization_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    now = utcnow()
    _seed_org(client, name="Anchor", created_at=now - timedelta(hours=1))
    older = _seed_org(client, name="Older", created_at=now - timedelta(hours=2))
    newer = _seed_org(client, name="Newer", created_at=now)

    _seed_member(client, older.id, role="owner")
    _seed_member(client, older.id, role="member")
    _seed_member(client, older.id, role="viewer")
    _seed_member(client, newer.id, role="admin")
    _seed_member(client, newer.id, role="admin")
    for _ in range(3):
        _seed_user(client)
    _seed_project(client, newer.id)

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/orgs/stats").json()
    feed = client.get(f"{PREFIX}/orgs/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /orgs/stats.
    assert body["counts"] == {
        "total_organizations": stats["total_organizations"],
        "total_members": stats["total_members"],
        "total_users": stats["total_users"],
        "average_members_per_org": stats["average_members_per_org"],
    }
    assert body["counts"] == {
        "total_organizations": 3,
        "total_members": 5,
        "total_users": 3,
        "average_members_per_org": round(5 / 3, 3),
    }
    assert body["by_role"] == stats["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 2},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    assert body["by_organization"] == stats["by_organization"]
    assert body["newest_org_at"] == stats["newest_org_at"]

    # recent_organizations is the bounded newest-first page from /orgs/feed, and
    # the recency signal is whole-scope (from stats, not just the bounded page).
    assert [item["org_id"] for item in body["recent_organizations"]] == [
        item["org_id"] for item in feed["items"][:1]
    ]
    assert body["recent_organizations"][0]["name"] == "Newer"
    assert body["recent_organizations"][0]["member_count"] == 2
    assert body["recent_organizations"][0]["project_count"] == 1
    assert set(body["recent_organizations"][0]) == _ITEM_KEYS
    assert body["newest_org_at"] == newer.created_at.isoformat().replace("+00:00", "Z")


def test_organization_domain_overview_org_scope_and_unknown_org(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o2.id, role="viewer")
    _seed_member(client, o2.id, role="member")

    scoped = _overview(client, org_id=o2.id)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {
        "total_organizations": 1,
        "total_members": 2,
        "total_users": 0,
        "average_members_per_org": 2.0,
    }
    assert [item["org_id"] for item in body["recent_organizations"]] == [str(o2.id)]
    assert all(item["org_id"] == str(o2.id) for item in body["by_organization"])

    # The scoped snapshot agrees with the scoped stats/feed.
    stats = client.get(f"{PREFIX}/orgs/stats", params={"org_id": str(o2.id)}).json()
    feed = client.get(f"{PREFIX}/orgs/feed").json()
    assert body["by_role"] == stats["by_role"]
    assert body["by_organization"] == stats["by_organization"]
    assert body["newest_org_at"] == stats["newest_org_at"]

    # An unknown-but-valid org yields a zero-filled 200 (matching both sources).
    missing = _overview(client, org_id=uuid4())
    assert missing.status_code == 200
    empty = missing.json()
    assert empty["counts"]["total_organizations"] == 0
    assert empty["recent_organizations"] == []
    assert empty["newest_org_at"] is None


def test_organization_domain_overview_alias_path(client):
    _clear(client)
    org = _seed_org(client, name="Aliased")

    aliased = client.get(f"{PREFIX}/organizations/overview", params={"org_id": str(org.id)})
    assert aliased.status_code == 200
    assert aliased.json()["counts"]["total_organizations"] == 1


def test_organization_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    for idx in range(3):
        _seed_org(client, name=f"Org {idx}")

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_organizations"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_organizations"] == 3
    assert sum(entry["members"] for entry in body["by_organization"]) == 0
    assert body["newest_org_at"] == body["recent_organizations"][0]["created_at"]


def test_organization_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_organizations"] == 0

    _seed_org(client, name="Live")
    second = _overview(client).json()
    assert second["counts"]["total_organizations"] == 1
    assert len(second["recent_organizations"]) == 1
    assert second["recent_organizations"][0]["name"] == "Live"
    assert second["newest_org_at"] == second["recent_organizations"][0]["created_at"]

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_organizations"] == 0
    assert after["recent_organizations"] == []
    assert after["newest_org_at"] is None


def test_organization_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"org_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.json()["error"]["request_id"] == response.headers["X-Request-ID"]
