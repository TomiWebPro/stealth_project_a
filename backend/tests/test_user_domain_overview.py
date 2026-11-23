"""Authoritative user-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX
from .test_user_stats import (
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
    "recent_users",
    "newest_user_at",
    "generated_at",
}
_COUNT_KEYS = {
    "total_users",
    "with_avatar",
    "total_memberships",
    "average_memberships_per_user",
}
_ITEM_KEYS = {
    "user_id",
    "email",
    "display_name",
    "avatar_url",
    "membership_count",
    "created_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/users/overview", params=params)


def test_user_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_users": 0,
        "with_avatar": 0,
        "total_memberships": 0,
        "average_memberships_per_user": 0.0,
    }
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["recent_users"] == []
    assert body["newest_user_at"] is None
    assert body["generated_at"]


def test_user_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    now = utcnow()
    older = _seed_user(client, created_at=now - timedelta(hours=2))
    _seed_user(client, created_at=now - timedelta(hours=1), avatar_url="https://cdn/a.png")
    newest = _seed_user(client, created_at=now, avatar_url="https://cdn/b.png")

    o1 = _seed_org(client, name="Org A")
    o2 = _seed_org(client, name="Org B")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o2.id, role="admin")

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/users/stats").json()
    feed = client.get(f"{PREFIX}/users/feed", params={"limit": 200}).json()

    # Whole-scope counts, breakdowns and recency agree with /users/stats.
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert body["counts"] == {
        "total_users": 3,
        "with_avatar": 2,
        "total_memberships": 3,
        "average_memberships_per_user": 1.0,
    }
    assert body["by_role"] == stats["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 1},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 0},
    ]
    assert body["by_organization"] == stats["by_organization"]
    assert body["newest_user_at"] == stats["newest_user_at"]

    # recent_users is the bounded newest-first page from /users/feed.
    assert [row["user_id"] for row in body["recent_users"]] == [
        row["user_id"] for row in feed["items"][:2]
    ]
    assert body["recent_users"][0]["user_id"] == str(newest.id)
    assert all(set(row) == _ITEM_KEYS for row in body["recent_users"])
    # Whole-scope totals are never bounded by the page.
    assert body["counts"]["total_users"] == feed["total"] == 3
    assert body["newest_user_at"] == newest.created_at.isoformat().replace("+00:00", "Z")
    assert body["recent_users"][-1]["user_id"] != str(older.id) or len(feed["items"]) == 3


def test_user_domain_overview_org_scope_keeps_user_totals_global(client):
    _clear(client)
    now = utcnow()
    _seed_user(client, created_at=now - timedelta(hours=1))
    _seed_user(client, created_at=now)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o2.id, role="viewer")
    _seed_member(client, o2.id, role="member")

    scoped = _overview(client, org_id=str(o2.id))
    assert scoped.status_code == 200
    body = scoped.json()

    stats = client.get(f"{PREFIX}/users/stats", params={"org_id": str(o2.id)}).json()
    feed = client.get(f"{PREFIX}/users/feed", params={"org_id": str(o2.id), "limit": 200}).json()
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    # User identity totals stay global even with an org scope.
    assert body["counts"]["total_users"] == 2
    assert body["counts"]["total_memberships"] == 2
    assert body["counts"]["average_memberships_per_user"] == 1.0
    assert body["by_role"] == stats["by_role"] == [
        {"role": "owner", "members": 0},
        {"role": "admin", "members": 0},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    assert body["by_organization"] == stats["by_organization"]
    assert [row["user_id"] for row in body["recent_users"]] == [
        row["user_id"] for row in feed["items"]
    ]

    # An unknown-but-valid org yields global users with zero-filled memberships.
    missing = _overview(client, org_id=uuid4())
    assert missing.status_code == 200
    empty = missing.json()
    assert empty["counts"]["total_users"] == 2
    assert empty["counts"]["total_memberships"] == 0
    assert all(entry["members"] == 0 for entry in empty["by_role"])
    assert empty["by_organization"] == []
    assert all(row["membership_count"] == 0 for row in empty["recent_users"])


def test_user_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    for _ in range(4):
        _seed_user(client)

    full = _overview(client, recent_limit=50).json()
    page = _overview(client, recent_limit=1).json()
    assert len(page["recent_users"]) == 1
    assert page["recent_users"] == full["recent_users"][:1]
    assert page["counts"] == full["counts"]
    assert page["by_role"] == full["by_role"]
    assert page["by_organization"] == full["by_organization"]
    assert page["newest_user_at"] == full["newest_user_at"]
    assert page["counts"]["total_users"] == 4


def test_user_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    before = _overview(client).json()
    assert before["counts"]["total_users"] == 0
    assert before["recent_users"] == []

    user = _seed_user(client, avatar_url="https://cdn/live.png")
    after = _overview(client).json()
    assert after["counts"]["total_users"] == 1
    assert after["counts"]["with_avatar"] == 1
    assert after["recent_users"][0]["user_id"] == str(user.id)
    assert after["newest_user_at"] == user.created_at.isoformat().replace("+00:00", "Z")

    _clear(client)
    restored = _overview(client).json()
    assert restored["counts"] == before["counts"]
    assert restored["recent_users"] == before["recent_users"]
    assert restored["newest_user_at"] is None


def test_user_domain_overview_literal_route_wins_over_nested_detail(client):
    _clear(client)
    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    user = _seed_user(client)
    detail = client.get(f"{PREFIX}/users/{user.id}/overview")
    assert detail.status_code == 200
    assert "counts" in detail.json()


def test_user_domain_overview_validation_errors(client):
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
