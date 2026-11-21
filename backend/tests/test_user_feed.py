"""Authoritative user/account feed endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.auth import Member, Organization, User
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"items", "total", "generated_at"}
_ITEM_KEYS = {
    "user_id",
    "email",
    "display_name",
    "avatar_url",
    "membership_count",
    "created_at",
}


def _feed(client, **params):
    return client.get(f"{PREFIX}/users/feed", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_user(client, *, created_at=None, avatar_url=None, name="User"):
    user = User(
        id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name=name,
        avatar_url=avatar_url,
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.USERS, str(user.id), user.model_dump(mode="json")
    )
    return user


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


def _seed_member(client, org_id, user_id, *, role="member", malformed=False, bad_doc=False):
    member = Member(
        user_id=user_id,
        email=f"{uuid4()}@example.com",
        display_name="Member",
        role=role,
        joined_at=utcnow(),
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
        key=lambda item: (item["created_at"], item["user_id"]),
        reverse=True,
    )


def test_user_feed_empty_store_is_zero_filled(client):
    _clear(client)

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total"] == 0
    assert body["items"] == []
    assert body["generated_at"]


def test_user_feed_is_newest_first_with_joined_memberships(client):
    _clear(client)
    now = utcnow()
    older = _seed_user(client, name="Older", created_at=now - timedelta(hours=2))
    newer = _seed_user(client, name="Newer", created_at=now, avatar_url="https://cdn/avatar.png")
    org_a = _seed_org(client, name="A")
    org_b = _seed_org(client, name="B")
    org_c = _seed_org(client, name="C")

    # One membership per (org, user), matching the authoritative ledger key.
    _seed_member(client, org_a.id, older.id, role="owner")
    _seed_member(client, org_b.id, older.id, role="member")
    _seed_member(client, org_c.id, newer.id, role="admin")

    body = _feed(client).json()
    assert set(body) == _KEYS
    assert body["total"] == 2
    items = body["items"]
    assert len(items) == 2
    assert _sorted_desc(items)
    for item in items:
        assert set(item) == _ITEM_KEYS

    newest = items[0]
    assert newest["user_id"] == str(newer.id)
    assert newest["email"] == newer.email
    assert newest["display_name"] == "Newer"
    assert newest["avatar_url"] == "https://cdn/avatar.png"
    assert newest["membership_count"] == 1

    oldest = items[1]
    assert oldest["user_id"] == str(older.id)
    assert oldest["avatar_url"] is None
    assert oldest["membership_count"] == 2


def test_user_feed_limit_bounds_page_but_not_total(client):
    _clear(client)
    for i in range(4):
        _seed_user(client, name=f"User {i}", created_at=utcnow() - timedelta(seconds=i))

    body = _feed(client, limit=2).json()
    assert body["total"] == 4
    assert len(body["items"]) == 2
    assert _sorted_desc(body["items"])


def test_user_feed_org_scope_narrows_only_membership_counts(client):
    _clear(client)
    org_a = _seed_org(client, name="A")
    org_b = _seed_org(client, name="B")
    org_c = _seed_org(client, name="C")
    user = _seed_user(client)
    _seed_member(client, org_a.id, user.id, role="owner")
    _seed_member(client, org_b.id, user.id, role="member")
    _seed_member(client, org_c.id, user.id, role="viewer")

    global_body = _feed(client).json()
    assert global_body["total"] == 1
    assert global_body["items"][0]["membership_count"] == 3

    scoped = _feed(client, org_id=str(org_a.id)).json()
    assert scoped["total"] == 1  # account list stays global
    assert scoped["items"][0]["user_id"] == str(user.id)
    assert scoped["items"][0]["membership_count"] == 1

    # An unknown-but-valid org keeps the account but zeroes its count, matching
    # GET /users/stats?org_id= (global identity totals, zeroed memberships).
    unknown = _feed(client, org_id=str(uuid4())).json()
    assert unknown["total"] == 1
    assert unknown["items"][0]["membership_count"] == 0


def test_user_feed_ignores_orphan_and_malformed_members(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client)
    _seed_member(client, org.id, user.id, role="viewer")

    # Orphan org, malformed discriminator and malformed member document are all
    # skipped, exactly as UserStatsRepository rebuilds memberships.
    _seed_member(client, uuid4(), user.id, role="owner")
    _seed_member(client, org.id, uuid4(), role="admin", malformed=True)
    _seed_member(client, org.id, uuid4(), role="admin", bad_doc=True)

    body = _feed(client).json()
    assert body["total"] == 1
    assert body["items"][0]["membership_count"] == 1


def test_user_feed_totals_agree_with_user_stats(client):
    _clear(client)
    org_a = _seed_org(client)
    org_b = _seed_org(client)
    u1 = _seed_user(client)
    u2 = _seed_user(client)
    _seed_member(client, org_a.id, u1.id, role="owner")
    _seed_member(client, org_a.id, u2.id, role="viewer")
    _seed_member(client, org_b.id, u2.id, role="member")

    feed = _feed(client).json()
    stats = client.get(f"{PREFIX}/users/stats").json()
    assert feed["total"] == stats["total_users"] == 2
    assert sum(item["membership_count"] for item in feed["items"]) == stats["total_memberships"] == 3

    scoped = _feed(client, org_id=str(org_a.id)).json()
    scoped_stats = client.get(f"{PREFIX}/users/stats", params={"org_id": str(org_a.id)}).json()
    assert scoped["total"] == scoped_stats["total_users"] == 2
    assert sum(item["membership_count"] for item in scoped["items"]) == scoped_stats["total_memberships"] == 2


def test_user_feed_is_derived_live_from_the_store(client):
    _clear(client)
    assert _feed(client).json()["total"] == 0

    org = _seed_org(client)
    user = _seed_user(client)
    member = _seed_member(client, org.id, user.id, role="owner")
    assert _feed(client).json()["items"][0]["membership_count"] == 1

    client.app.state.store.delete(Collections.MEMBERS, f"{org.id}:{member.user_id}")
    assert _feed(client).json()["items"][0]["membership_count"] == 0

    client.app.state.store.delete(Collections.USERS, str(user.id))
    assert _feed(client).json()["total"] == 0


def test_user_feed_literal_route_coexists_with_other_user_routes(client):
    user = _seed_user(client)

    assert _feed(client).status_code == 200
    assert client.get(f"{PREFIX}/users/stats").status_code == 200
    overview = client.get(f"{PREFIX}/users/{user.id}/overview")
    assert overview.status_code == 200
    assert overview.json()["user_id"] == str(user.id)


def test_user_feed_invalid_limit_and_org_id_use_shared_422_envelope(client):
    _clear(client)
    for bad_limit in (0, 201):
        response = _feed(client, limit=bad_limit)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]

    response = _feed(client, org_id="not-a-uuid")
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == response.headers["X-Request-ID"]
