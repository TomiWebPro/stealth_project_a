"""Authoritative membership-domain overview endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_membership_stats import _clear, _seed_member, _seed_org

_KEYS = {
    "counts",
    "by_role",
    "by_organization",
    "recent_memberships",
    "newest_membership_at",
    "generated_at",
}
_COUNT_KEYS = {
    "total_memberships",
    "total_organizations",
    "total_users",
    "average_memberships_per_user",
}
_ROLES = [
    {"role": "owner", "members": 0},
    {"role": "admin", "members": 0},
    {"role": "member", "members": 0},
    {"role": "viewer", "members": 0},
]
_MEMBER_KEYS = {
    "org_id",
    "org_name",
    "org_slug",
    "user_id",
    "email",
    "display_name",
    "avatar_url",
    "role",
    "joined_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/memberships/overview", params=params)


def test_membership_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_memberships": 0,
        "total_organizations": 0,
        "total_users": 0,
        "average_memberships_per_user": 0.0,
    }
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["recent_memberships"] == []
    assert body["newest_membership_at"] is None
    assert body["generated_at"]


def test_membership_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o2.id, role="viewer")

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/memberships/stats").json()
    feed = client.get(f"{PREFIX}/memberships/feed", params={"limit": 50}).json()

    assert body["counts"] == {
        "total_memberships": stats["total_memberships"],
        "total_organizations": stats["total_organizations"],
        "total_users": stats["total_users"],
        "average_memberships_per_user": stats["average_memberships_per_user"],
    }
    assert body["by_role"] == stats["by_role"]
    assert body["by_organization"] == stats["by_organization"]
    assert body["newest_membership_at"] == stats["newest_membership_at"]

    # recent_memberships is the bounded deterministic page from /memberships/feed.
    assert body["recent_memberships"] == feed["items"][:2]
    assert all(set(row) == _MEMBER_KEYS for row in body["recent_memberships"])
    # Whole-scope counts/breakdowns are never bounded by the page.
    assert body["counts"]["total_memberships"] == feed["total"] == 3
    assert sum(row["members"] for row in body["by_role"]) == 3
    assert sum(row["members"] for row in body["by_organization"]) == 3


def test_membership_domain_overview_org_and_role_scopes(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o2.id, role="admin")

    scoped = _overview(client, org_id=o1.id).json()
    assert scoped["counts"]["total_memberships"] == 2
    assert scoped["counts"]["total_organizations"] == 1
    assert scoped["by_organization"] == [{"org_id": str(o1.id), "members": 2}]
    assert all(row["org_id"] == str(o1.id) for row in scoped["recent_memberships"])
    stats = client.get(f"{PREFIX}/memberships/stats", params={"org_id": str(o1.id)}).json()
    feed = client.get(f"{PREFIX}/memberships/feed", params={"org_id": str(o1.id)}).json()
    assert scoped["counts"] == {
        "total_memberships": stats["total_memberships"],
        "total_organizations": stats["total_organizations"],
        "total_users": stats["total_users"],
        "average_memberships_per_user": stats["average_memberships_per_user"],
    }
    assert scoped["recent_memberships"] == feed["items"]

    admins = _overview(client, role="admin").json()
    assert admins["counts"]["total_memberships"] == 1
    assert admins["by_role"] == [
        {"role": "owner", "members": 0},
        {"role": "admin", "members": 1},
        {"role": "member", "members": 0},
        {"role": "viewer", "members": 0},
    ]
    assert all(row["role"] == "admin" for row in admins["recent_memberships"])

    # Independent scopes compose.
    both = _overview(client, org_id=o1.id, role="owner").json()
    assert both["counts"]["total_memberships"] == 1
    assert all(
        row["org_id"] == str(o1.id) and row["role"] == "owner"
        for row in both["recent_memberships"]
    )


def test_membership_domain_overview_unknown_org_is_zero_filled(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    _seed_member(client, o1.id, role="owner")

    missing = _overview(client, org_id=uuid4())
    assert missing.status_code == 200
    body = missing.json()
    assert body["counts"]["total_memberships"] == 0
    assert body["counts"]["total_organizations"] == 0
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["recent_memberships"] == []
    assert body["newest_membership_at"] is None


def test_membership_domain_overview_recent_limit_bounds_only_the_page(client):
    _clear(client)
    org = _seed_org(client)
    for _ in range(4):
        _seed_member(client, org.id, role="member")

    stats = client.get(f"{PREFIX}/memberships/stats").json()
    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_memberships"]) == 1
    assert body["counts"]["total_memberships"] == stats["total_memberships"] == 4
    assert sum(row["members"] for row in body["by_role"]) == 4
    assert sum(row["members"] for row in body["by_organization"]) == 4


def test_membership_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    first = _overview(client).json()
    assert first["counts"]["total_memberships"] == 0
    assert first["recent_memberships"] == []

    org = _seed_org(client)
    _seed_member(client, org.id, role="owner")
    second = _overview(client).json()
    assert second["counts"]["total_memberships"] == 1
    assert second["counts"]["total_organizations"] == 1
    assert second["by_role"][0] == {"role": "owner", "members": 1}
    assert second["newest_membership_at"] is not None
    assert len(second["recent_memberships"]) == 1

    _seed_member(client, org.id, role="viewer")
    third = _overview(client).json()
    assert third["counts"]["total_memberships"] == 2

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_memberships"] == 0
    assert after["recent_memberships"] == []
    assert after["newest_membership_at"] is None


def test_membership_domain_overview_literal_route_resolves(client):
    _clear(client)
    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS


def test_membership_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"org_id": "not-a-uuid"},
        {"role": "not-a-role"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
