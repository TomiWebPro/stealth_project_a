"""Authoritative membership feed endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.auth import Member, Organization, User
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"items", "total", "generated_at"}
_ITEM_KEYS = {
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


def _feed(client, **params):
    return client.get(f"{PREFIX}/memberships/feed", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_org(client, *, name="Org"):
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


def _seed_user(client, *, avatar_url=None, name="User"):
    user = User(
        id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name=name,
        avatar_url=avatar_url,
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.USERS, str(user.id), user.model_dump(mode="json")
    )
    return user


def _seed_member(
    client,
    org_id,
    user_id,
    *,
    role="member",
    joined_at=None,
    email=None,
    display_name="Member",
    malformed=False,
    bad_doc=False,
):
    member = Member(
        user_id=user_id,
        email=email or f"{uuid4()}@example.com",
        display_name=display_name,
        role=role,
        joined_at=joined_at or utcnow(),
    )
    document = member.model_dump(mode="json")
    document["_org_id"] = "not-a-uuid" if malformed else str(org_id)
    if bad_doc:
        document.pop("role")
    client.app.state.store.put(
        Collections.MEMBERS, f"{org_id}:{user_id}", document
    )
    return member


def _sorted_desc(items):
    return items == sorted(
        items,
        key=lambda item: (item["joined_at"], item["org_id"], item["user_id"]),
        reverse=True,
    )


def test_membership_feed_empty_store_is_zero_filled(client):
    _clear(client)

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total"] == 0
    assert body["items"] == []
    assert body["generated_at"]


def test_membership_feed_is_newest_first_with_joined_identity(client):
    _clear(client)
    now = utcnow()
    org_a = _seed_org(client, name="Alpha")
    org_b = _seed_org(client, name="Beta")
    older_user = _seed_user(client, name="Older")
    newer_user = _seed_user(client, name="Newer", avatar_url="https://cdn/avatar.png")

    older = _seed_member(
        client,
        org_a.id,
        older_user.id,
        role="owner",
        joined_at=now - timedelta(hours=2),
        email="older@example.com",
        display_name="Older Member",
    )
    newer = _seed_member(
        client,
        org_b.id,
        newer_user.id,
        role="admin",
        joined_at=now,
        email="newer@example.com",
        display_name="Newer Member",
    )

    body = _feed(client).json()
    assert set(body) == _KEYS
    assert body["total"] == 2
    items = body["items"]
    assert len(items) == 2
    assert _sorted_desc(items)
    for item in items:
        assert set(item) == _ITEM_KEYS

    newest = items[0]
    assert newest["org_id"] == str(org_b.id)
    assert newest["org_name"] == "Beta"
    assert newest["org_slug"] == org_b.slug
    assert newest["user_id"] == str(newer_user.id)
    assert newest["email"] == "newer@example.com"
    assert newest["display_name"] == "Newer Member"
    assert newest["avatar_url"] == "https://cdn/avatar.png"
    assert newest["role"] == "admin"
    assert newest["joined_at"] == newer.joined_at.isoformat().replace("+00:00", "Z")

    oldest = items[1]
    assert oldest["org_id"] == str(org_a.id)
    assert oldest["org_name"] == "Alpha"
    assert oldest["user_id"] == str(older_user.id)
    assert oldest["avatar_url"] is None
    assert oldest["role"] == "owner"
    assert oldest["joined_at"] == older.joined_at.isoformat().replace("+00:00", "Z")


def test_membership_feed_limit_bounds_page_but_not_total(client):
    _clear(client)
    org = _seed_org(client)
    now = utcnow()
    for index in range(4):
        user = _seed_user(client)
        _seed_member(
            client, org.id, user.id, joined_at=now - timedelta(seconds=index)
        )

    body = _feed(client, limit=2).json()
    assert body["total"] == 4
    assert len(body["items"]) == 2
    assert _sorted_desc(body["items"])


def test_membership_feed_org_scope_and_unknown_org(client):
    _clear(client)
    org_a = _seed_org(client, name="A")
    org_b = _seed_org(client, name="B")
    user_a = _seed_user(client)
    user_b = _seed_user(client)
    _seed_member(client, org_a.id, user_a.id, role="owner")
    _seed_member(client, org_b.id, user_b.id, role="viewer")

    scoped = _feed(client, org_id=str(org_a.id)).json()
    assert scoped["total"] == 1
    assert len(scoped["items"]) == 1
    assert scoped["items"][0]["org_id"] == str(org_a.id)
    assert scoped["items"][0]["user_id"] == str(user_a.id)

    # An unknown-but-valid org yields a zero-filled page, matching the
    # zero-filled 200 behavior of the other org-scoped aggregate endpoints.
    unknown = _feed(client, org_id=str(uuid4())).json()
    assert unknown["total"] == 0
    assert unknown["items"] == []


def test_membership_feed_role_filter(client):
    _clear(client)
    org = _seed_org(client)
    now = utcnow()
    for role in ("owner", "admin", "member", "viewer"):
        user = _seed_user(client)
        _seed_member(client, org.id, user.id, role=role, joined_at=now)

    all_roles = _feed(client).json()
    assert all_roles["total"] == 4

    owners = _feed(client, role="owner").json()
    assert owners["total"] == 1
    assert owners["items"][0]["role"] == "owner"

    viewers = _feed(client, role="viewer").json()
    assert viewers["total"] == 1
    assert viewers["items"][0]["role"] == "viewer"

    # Scopes compose: an org + role filter narrows to one row.
    scoped = _feed(client, org_id=str(org.id), role="admin").json()
    assert scoped["total"] == 1
    assert scoped["items"][0]["role"] == "admin"


def test_membership_feed_skips_malformed_members_and_falls_back_for_missing_org(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client)
    _seed_member(client, org.id, user.id, role="owner")

    # A malformed discriminator and a malformed member document are skipped.
    _seed_member(client, org.id, uuid4(), role="admin", malformed=True)
    _seed_member(client, org.id, uuid4(), role="admin", bad_doc=True)

    # A membership whose org is missing keeps the link with a stable fallback.
    missing_org_id = uuid4()
    orphan_user = _seed_user(client, name="Orphan")
    _seed_member(client, missing_org_id, orphan_user.id, role="member")

    body = _feed(client).json()
    assert body["total"] == 2
    items = {item["user_id"]: item for item in body["items"]}
    assert set(items) == {str(user.id), str(orphan_user.id)}
    assert items[str(user.id)]["org_name"] == org.name
    assert items[str(orphan_user.id)]["org_id"] == str(missing_org_id)
    assert items[str(orphan_user.id)]["org_name"] == "Unknown organization"
    assert items[str(orphan_user.id)]["org_slug"] == "unknown"


def test_membership_feed_totals_agree_with_org_stats(client):
    _clear(client)
    org_a = _seed_org(client)
    org_b = _seed_org(client)
    for org in (org_a, org_a, org_b):
        _seed_member(client, org.id, uuid4(), role="member")

    feed = _feed(client).json()
    stats = client.get(f"{PREFIX}/orgs/stats").json()
    assert feed["total"] == stats["total_members"] == 3

    scoped = _feed(client, org_id=str(org_a.id)).json()
    scoped_stats = client.get(
        f"{PREFIX}/orgs/stats", params={"org_id": str(org_a.id)}
    ).json()
    assert scoped["total"] == scoped_stats["total_members"] == 2


def test_membership_feed_is_derived_live_from_the_store(client):
    _clear(client)
    assert _feed(client).json()["total"] == 0

    org = _seed_org(client)
    user = _seed_user(client)
    member = _seed_member(client, org.id, user.id, role="owner")
    assert _feed(client).json()["total"] == 1

    client.app.state.store.delete(Collections.MEMBERS, f"{org.id}:{member.user_id}")
    assert _feed(client).json()["total"] == 0


def test_membership_feed_literal_route_coexists_with_member_routes(client):
    org = _seed_org(client)
    user = _seed_user(client)
    _seed_member(client, org.id, user.id, role="owner")

    assert _feed(client).status_code == 200
    members = client.get(f"{PREFIX}/orgs/{org.id}/members")
    assert members.status_code == 200
    overview = client.get(f"{PREFIX}/orgs/{org.id}/members/{user.id}/overview")
    assert overview.status_code == 200
    assert overview.json()["user_id"] == str(user.id)


def test_membership_feed_invalid_limit_org_id_and_role_use_shared_422_envelope(client):
    _clear(client)
    for bad_limit in (0, 201):
        response = _feed(client, limit=bad_limit)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]

    response = _feed(client, org_id="not-a-uuid")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"

    response = _feed(client, role="superuser")
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == response.headers["X-Request-ID"]
