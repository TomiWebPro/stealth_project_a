"""Authoritative membership statistics endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "total_memberships",
    "total_organizations",
    "total_users",
    "by_role",
    "by_organization",
    "average_memberships_per_user",
    "newest_membership_at",
    "generated_at",
}
_ROLES = [
    {"role": "owner", "members": 0},
    {"role": "admin", "members": 0},
    {"role": "member", "members": 0},
    {"role": "viewer", "members": 0},
]


def _stats(client, **params):
    return client.get(f"{PREFIX}/memberships/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_org(client, *, name="Org"):
    from app.schemas.auth import Organization
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    org = Organization(
        id=uuid4(),
        name=name,
        slug=f"org-{uuid4()}",
        created_at=utcnow(),
        metadata={},
    )
    client.app.state.store.put(
        Collections.ORGANIZATIONS, str(org.id), org.model_dump(mode="json")
    )
    return org


def _seed_member(client, org_id, *, role="member", user_id=None, joined_at=None):
    from app.schemas.auth import Member
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    member = Member(
        user_id=user_id or uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Member",
        role=role,
        joined_at=joined_at or utcnow(),
    )
    document = member.model_dump(mode="json")
    document["_org_id"] = str(org_id)
    client.app.state.store.put(
        Collections.MEMBERS, f"{org_id}:{member.user_id}", document
    )
    return member


def test_membership_stats_empty_store_is_zero_filled(client):
    _clear(client)

    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total_memberships"] == 0
    assert body["total_organizations"] == 0
    assert body["total_users"] == 0
    assert body["by_role"] == _ROLES
    assert body["by_organization"] == []
    assert body["average_memberships_per_user"] == 0.0
    assert body["newest_membership_at"] is None
    assert body["generated_at"]


def test_membership_stats_derives_totals_breakdowns_and_recency(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    shared_user = uuid4()
    o1 = _seed_org(client, name="Org A")
    o2 = _seed_org(client, name="Org B")
    o3 = _seed_org(client, name="Org C — no members")
    _seed_member(client, o1.id, role="owner", user_id=shared_user, joined_at=now - timedelta(hours=4))
    _seed_member(client, o1.id, role="member", joined_at=now - timedelta(hours=3))
    _seed_member(client, o1.id, role="viewer", joined_at=now - timedelta(hours=2))
    _seed_member(client, o2.id, role="admin", joined_at=now - timedelta(hours=1))
    _seed_member(client, o2.id, role="admin", user_id=shared_user, joined_at=now)

    body = _stats(client).json()
    assert body["total_memberships"] == 5
    assert body["total_organizations"] == 3  # includes the empty org, matching /orgs/stats
    assert body["total_users"] == 4  # shared_user counted once
    assert body["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 2},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    # Descending member count then org id: o1 (3) before o2 (2) before o3 (0).
    assert body["by_organization"] == [
        {"org_id": str(o1.id), "members": 3},
        {"org_id": str(o2.id), "members": 2},
        {"org_id": str(o3.id), "members": 0},
    ]
    assert body["average_memberships_per_user"] == 1.25
    assert body["newest_membership_at"] == now.isoformat().replace("+00:00", "Z")

    # The breakdowns partition the membership total.
    assert sum(row["members"] for row in body["by_role"]) == 5
    assert sum(row["members"] for row in body["by_organization"]) == 5


def test_membership_stats_agrees_with_org_and_user_stats(client):
    """The unscoped snapshot must not drift from the canonical auth aggregates."""
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o2.id, role="viewer")

    membership = _stats(client).json()
    org = client.get(f"{PREFIX}/orgs/stats").json()
    user = client.get(f"{PREFIX}/users/stats").json()

    assert membership["total_memberships"] == org["total_members"] == user["total_memberships"]
    assert membership["total_organizations"] == org["total_organizations"]
    assert membership["by_role"] == org["by_role"]
    assert membership["by_organization"] == org["by_organization"]


def test_membership_stats_org_scope_and_unknown_org(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o1.id, role="viewer")
    _seed_member(client, o2.id, role="admin")

    scoped = _stats(client, org_id=o1.id)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_memberships"] == 3
    assert body["total_organizations"] == 1
    assert body["total_users"] == 3
    assert body["by_role"] == [
        {"role": "owner", "members": 1},
        {"role": "admin", "members": 0},
        {"role": "member", "members": 1},
        {"role": "viewer", "members": 1},
    ]
    assert body["by_organization"] == [{"org_id": str(o1.id), "members": 3}]
    assert body["average_memberships_per_user"] == 1.0

    # An unknown but well-formed org yields a zero-filled 200 snapshot.
    missing = _stats(client, org_id=uuid4()).json()
    assert missing["total_memberships"] == 0
    assert missing["total_organizations"] == 0
    assert missing["total_users"] == 0
    assert missing["by_role"] == _ROLES
    assert missing["by_organization"] == []
    assert missing["average_memberships_per_user"] == 0.0
    assert missing["newest_membership_at"] is None

    all_body = _stats(client).json()
    assert all_body["total_memberships"] == 4
    assert sum(row["members"] for row in all_body["by_organization"]) == 4


def test_membership_stats_role_filter(client):
    _clear(client)
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="admin")
    _seed_member(client, o2.id, role="admin")
    _seed_member(client, o1.id, role="viewer")

    body = _stats(client, role="admin").json()
    assert body["total_memberships"] == 2
    assert body["total_organizations"] == 2  # all orgs remain in the zero-filled breakdown
    assert body["total_users"] == 2
    assert body["by_role"] == [
        {"role": "owner", "members": 0},
        {"role": "admin", "members": 2},
        {"role": "member", "members": 0},
        {"role": "viewer", "members": 0},
    ]
    # A count tie is broken by ascending org id for deterministic ordering.
    assert body["by_organization"] == sorted(
        [
            {"org_id": str(o1.id), "members": 1},
            {"org_id": str(o2.id), "members": 1},
        ],
        key=lambda row: row["org_id"],
    )
    assert sum(row["members"] for row in body["by_role"]) == 2

    # Independent org + role scopes compose.
    scoped = _stats(client, org_id=o1.id, role="admin").json()
    assert scoped["total_memberships"] == 1
    assert scoped["by_organization"] == [{"org_id": str(o1.id), "members": 1}]


def test_membership_stats_rejects_malformed_filters(client):
    _clear(client)

    bad_org = _stats(client, org_id="not-a-uuid")
    assert bad_org.status_code == 422
    error = bad_org.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == bad_org.headers["X-Request-ID"]

    bad_role = _stats(client, role="not-a-role")
    assert bad_role.status_code == 422
    assert bad_role.json()["error"]["code"] == "validation_error"
    assert bad_role.headers["X-Request-ID"]


def test_membership_stats_ignores_orphan_and_malformed_member_documents(client):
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


def test_membership_stats_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _stats(client).json()["total_memberships"] == 0

    org = _seed_org(client)
    member = _seed_member(client, org.id, role="owner")
    snapshot = _stats(client).json()
    assert snapshot["total_memberships"] == 1
    assert snapshot["by_role"][0] == {"role": "owner", "members": 1}
    assert snapshot["average_memberships_per_user"] == 1.0

    _seed_member(client, org.id, role="member")
    assert _stats(client).json()["total_memberships"] == 2

    client.app.state.store.delete(Collections.MEMBERS, f"{org.id}:{member.user_id}")
    after_delete = _stats(client).json()
    assert after_delete["total_memberships"] == 1
    assert after_delete["by_organization"] == [{"org_id": str(org.id), "members": 1}]

    client.app.state.store.delete(Collections.ORGANIZATIONS, str(org.id))
    assert _stats(client).json()["total_memberships"] == 0  # remaining member is now an orphan

    _clear(client)
    cleared = _stats(client).json()
    assert cleared["total_memberships"] == 0
    assert cleared["newest_membership_at"] is None
