"""Authoritative user/community statistics endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "total_users",
    "with_avatar",
    "total_memberships",
    "by_role",
    "by_organization",
    "average_memberships_per_user",
    "newest_user_at",
    "generated_at",
}
_ROLES = [
    {"role": "owner", "members": 0},
    {"role": "admin", "members": 0},
    {"role": "member", "members": 0},
    {"role": "viewer", "members": 0},
]


def _stats(client, **params):
    return client.get(f"{PREFIX}/users/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_user(client, *, created_at=None, avatar_url=None):
    from app.schemas.auth import User
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    user = User(
        id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="User",
        avatar_url=avatar_url,
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.USERS, str(user.id), user.model_dump(mode="json")
    )
    return user


def _seed_org(client, *, name="Org", created_at=None):
    from app.schemas.auth import Organization
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    org = Organization(
        id=uuid4(),
        name=name,
        slug=f"org-{uuid4()}",
        created_at=created_at or utcnow(),
        metadata={},
    )
    client.app.state.store.put(
        Collections.ORGANIZATIONS, str(org.id), org.model_dump(mode="json")
    )
    return org


def _seed_member(client, org_id, *, role="member"):
    from app.schemas.auth import Member
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    member = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Member",
        role=role,
        joined_at=utcnow(),
    )
    document = member.model_dump(mode="json")
    document["_org_id"] = str(org_id)
    client.app.state.store.put(
        Collections.MEMBERS, f"{org_id}:{member.user_id}", document
    )
    return member


def test_user_stats_empty_store_is_zero_filled(client):
    _clear(client)

    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total_users"] == 0
    assert body["with_avatar"] == 0
    assert body["total_memberships"] == 0
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["average_memberships_per_user"] == 0.0
    assert body["newest_user_at"] is None
    assert body["generated_at"]


def test_user_stats_derives_totals_breakdowns_and_recency(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    _seed_user(client, created_at=now - timedelta(hours=2))
    _seed_user(client, created_at=now - timedelta(hours=1))
    newest = _seed_user(client, created_at=now, avatar_url="https://cdn/avatar.png")

    o1 = _seed_org(client, name="Org A")
    o2 = _seed_org(client, name="Org B")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o1.id, role="viewer")
    _seed_member(client, o2.id, role="admin")
    _seed_member(client, o2.id, role="admin")

    body = _stats(client).json()
    assert body["total_users"] == 3
    assert body["with_avatar"] == 1
    assert body["total_memberships"] == 5
    assert body["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 2},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    # Descending member count then org id: o1 (3) before o2 (2).
    assert body["by_organization"] == [
        {"org_id": str(o1.id), "members": 3},
        {"org_id": str(o2.id), "members": 2},
    ]
    assert body["average_memberships_per_user"] == 1.667
    assert body["newest_user_at"] == newest.created_at.isoformat().replace("+00:00", "Z")
    # The breakdowns partition the membership total.
    assert sum(row["members"] for row in body["by_role"]) == 5
    assert sum(row["members"] for row in body["by_organization"]) == 5


def test_user_stats_org_scope_and_unknown_org(client):
    _clear(client)
    user = _seed_user(client, avatar_url="https://cdn/avatar.png")
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o1.id, role="viewer")
    _seed_member(client, o2.id, role="admin")

    scoped = _stats(client, org_id=o1.id)
    assert scoped.status_code == 200
    body = scoped.json()
    # User identity metrics stay global even with an org scope.
    assert body["total_users"] == 1
    assert body["with_avatar"] == 1
    assert body["newest_user_at"] == user.created_at.isoformat().replace("+00:00", "Z")
    assert body["total_memberships"] == 3
    assert body["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 0},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    assert body["by_organization"] == [{"org_id": str(o1.id), "members": 3}]
    assert body["average_memberships_per_user"] == 3.0

    # An unknown but well-formed org yields zero-filled membership breakdowns;
    # user totals stay global, matching GET /orgs/stats?org_id= semantics.
    missing = _stats(client, org_id=uuid4()).json()
    assert missing["total_users"] == 1
    assert missing["with_avatar"] == 1
    assert missing["total_memberships"] == 0
    assert missing["by_role"] == _ROLES
    assert missing["by_organization"] == []
    assert missing["average_memberships_per_user"] == 0.0

    all_body = _stats(client).json()
    assert all_body["total_memberships"] == 4
    assert sum(row["members"] for row in all_body["by_organization"]) == 4


def test_user_stats_rejects_malformed_org_id(client):
    _clear(client)

    response = _stats(client, org_id="not-a-uuid")
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_user_stats_ignores_orphan_and_malformed_member_documents(client):
    from app.schemas.auth import Member
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    _clear(client)
    org = _seed_org(client)
    _seed_member(client, org.id, role="viewer")

    orphan = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Orphan",
        role="owner",
        joined_at=utcnow(),
    ).model_dump(mode="json")
    orphan["_org_id"] = str(uuid4())  # references a non-existent org
    client.app.state.store.put(Collections.MEMBERS, f"orphan:{uuid4()}", orphan)

    malformed_org = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Bad org id",
        role="admin",
        joined_at=utcnow(),
    ).model_dump(mode="json")
    malformed_org["_org_id"] = "not-a-uuid"
    client.app.state.store.put(Collections.MEMBERS, f"bad-org:{uuid4()}", malformed_org)

    bad_role = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Bad role",
        role="viewer",
        joined_at=utcnow(),
    ).model_dump(mode="json")
    bad_role["role"] = "not-a-role"
    bad_role["_org_id"] = str(org.id)
    client.app.state.store.put(Collections.MEMBERS, f"bad-role:{uuid4()}", bad_role)

    body = _stats(client).json()
    assert body["total_memberships"] == 1
    assert body["by_role"] == [
        {"role": "owner", "members": 0},
        {"role": "admin", "members": 0},
        {"role": "member", "members": 0},
        {"role": "viewer", "members": 1},
    ]
    assert body["by_organization"] == [{"org_id": str(org.id), "members": 1}]


def test_user_stats_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _stats(client).json()["total_users"] == 0

    first = _seed_user(client)
    org = _seed_org(client)
    member = _seed_member(client, org.id, role="owner")
    snapshot = _stats(client).json()
    assert snapshot["total_users"] == 1
    assert snapshot["total_memberships"] == 1
    assert snapshot["by_role"][0] == {"role": "owner", "members": 1}
    assert snapshot["average_memberships_per_user"] == 1.0

    _seed_user(client, avatar_url="https://cdn/second.png")
    assert _stats(client).json()["total_users"] == 2
    assert _stats(client).json()["with_avatar"] == 1

    client.app.state.store.delete(Collections.MEMBERS, f"{org.id}:{member.user_id}")
    after_delete = _stats(client).json()
    assert after_delete["total_memberships"] == 0
    assert after_delete["by_organization"] == [{"org_id": str(org.id), "members": 0}]
    assert after_delete["average_memberships_per_user"] == 0.0

    client.app.state.store.delete(Collections.USERS, str(first.id))
    assert _stats(client).json()["total_users"] == 1

    _clear(client)
    cleared = _stats(client).json()
    assert cleared["total_users"] == 0
    assert cleared["newest_user_at"] is None


def test_user_stats_literal_route_wins_over_user_id_overview(client):
    _clear(client)
    user = _seed_user(client)

    stats = _stats(client)
    assert stats.status_code == 200
    assert set(stats.json()) == _KEYS

    overview = client.get(f"{PREFIX}/users/{user.id}/overview")
    assert overview.status_code == 200
    assert overview.json()["user_id"] == str(user.id)
