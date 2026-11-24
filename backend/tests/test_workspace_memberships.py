"""Authoritative workspace membership-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.auth import Member, Organization, User
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"memberships", "total", "by_role", "by_organization", "generated_at"}
_ROW_KEYS = {
    "org_id",
    "org_name",
    "org_slug",
    "user_id",
    "email",
    "display_name",
    "avatar_url",
    "role",
    "joined_at",
    "counts",
}
_COUNT_KEYS = {"projects", "conversations", "comments", "presence"}
_ROLE_KEYS = {"role", "members"}
_ORG_KEYS = {"org_id", "members"}
_ROLES = ("owner", "admin", "member", "viewer")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/memberships", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/memberships/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/memberships/stats", params=params)


def _overview(client, org_id, user_id):
    return client.get(f"{PREFIX}/orgs/{org_id}/members/{user_id}/overview")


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


def _seed_user(client, *, name="User", avatar_url=None):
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


def _seed_member(client, org, user, *, role="member", joined_at=None):
    member = Member(
        user_id=user.id,
        email=user.email,
        display_name=user.display_name,
        role=role,
        joined_at=joined_at or utcnow(),
    )
    document = member.model_dump(mode="json")
    document["_org_id"] = str(org.id)
    client.app.state.store.put(
        Collections.MEMBERS, f"{org.id}:{user.id}", document
    )
    return member


def _row(body, org_id, user_id):
    return next(
        row
        for row in body["memberships"]
        if row["org_id"] == str(org_id) and row["user_id"] == str(user_id)
    )


def test_workspace_memberships_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["memberships"] == []
    assert body["total"] == 0
    # by_role is zero-filled over all four canonical member roles.
    assert [(bucket["role"], bucket["members"]) for bucket in body["by_role"]] == [
        (role, 0) for role in _ROLES
    ]
    assert body["by_organization"] == []
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_memberships_shape_total_and_breakdowns_agree(client):
    _clear(client)
    org_a = _seed_org(client, name="Alpha")
    org_b = _seed_org(client, name="Beta")
    _seed_member(client, org_a, _seed_user(client), role="owner")
    _seed_member(client, org_b, _seed_user(client), role="member")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    feed = _feed(client).json()
    stats = _stats(client).json()

    assert set(body) == _KEYS
    assert body["total"] == feed["total"] == stats["total_memberships"] == 2
    assert len(body["memberships"]) == min(body["total"], 20)
    for row in body["memberships"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
    for bucket in body["by_role"]:
        assert set(bucket) == _ROLE_KEYS
    for bucket in body["by_organization"]:
        assert set(bucket) == _ORG_KEYS
    assert body["by_role"] == stats["by_role"]
    assert body["by_organization"] == stats["by_organization"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_memberships_rows_agree_with_single_membership_overview(client):
    _clear(client)
    org = _seed_org(client, name="Alpha")
    user = _seed_user(client, name="Ada", avatar_url="https://cdn/ada.png")
    _seed_member(client, org, user, role="admin")

    body = _board(client).json()
    row = _row(body, org.id, user.id)
    overview = _overview(client, org.id, user.id).json()
    assert overview["role"] == "admin"
    for key in (
        "org_id",
        "org_name",
        "org_slug",
        "user_id",
        "email",
        "display_name",
        "avatar_url",
        "role",
        "joined_at",
        "counts",
    ):
        assert row[key] == overview[key], key


def test_workspace_memberships_deterministic_newest_first_with_unique_rows(client):
    _clear(client)
    org = _seed_org(client)
    base = utcnow()
    users = [_seed_user(client, name=f"U{i}") for i in range(3)]
    for index, user in enumerate(users):
        _seed_member(
            client, org, user, joined_at=base + timedelta(seconds=index)
        )

    body = _board(client).json()
    order = [(row["joined_at"], row["org_id"], row["user_id"]) for row in body["memberships"]]
    assert order == sorted(order, reverse=True)
    keys = [(row["org_id"], row["user_id"]) for row in body["memberships"]]
    assert len(keys) == len(set(keys)) == body["total"] == 3


def test_workspace_memberships_filters_narrow_rows_total_and_breakdowns(client):
    _clear(client)
    org_a = _seed_org(client, name="Alpha")
    org_b = _seed_org(client, name="Beta")
    _seed_member(client, org_a, _seed_user(client), role="owner")
    _seed_member(client, org_b, _seed_user(client), role="member")
    _seed_member(client, org_b, _seed_user(client), role="member")

    full = _board(client).json()

    scoped = _board(client, org_id=str(org_b.id)).json()
    feed = _feed(client, org_id=str(org_b.id)).json()
    stats = _stats(client, org_id=str(org_b.id)).json()
    assert full["total"] == 3
    assert scoped["total"] == feed["total"] == stats["total_memberships"] == 2
    assert {(row["org_id"], row["user_id"]) for row in scoped["memberships"]} == {
        (item["org_id"], item["user_id"]) for item in feed["items"]
    }
    assert all(row["org_id"] == str(org_b.id) for row in scoped["memberships"])
    assert scoped["by_role"] == stats["by_role"]
    assert scoped["by_organization"] == stats["by_organization"]
    assert [bucket["org_id"] for bucket in scoped["by_organization"]] == [str(org_b.id)]

    role_scoped = _board(client, role="owner").json()
    assert role_scoped["total"] == 1
    assert all(row["role"] == "owner" for row in role_scoped["memberships"])
    assert role_scoped["by_role"] == _stats(client, role="owner").json()["by_role"]


def test_workspace_memberships_unknown_but_valid_org_is_zero_filled_200(client):
    _clear(client)
    org = _seed_org(client)
    _seed_member(client, org, _seed_user(client))

    response = _board(client, org_id=str(uuid4()))
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["memberships"] == []
    assert body["total"] == 0
    assert body["by_organization"] == []
    assert [bucket["members"] for bucket in body["by_role"]] == [0, 0, 0, 0]
    assert response.headers["X-Request-ID"]


def test_workspace_memberships_limit_bounds_page_only(client):
    _clear(client)
    org = _seed_org(client)
    for _ in range(3):
        _seed_member(client, org, _seed_user(client))

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["memberships"]) == 2
    assert page["memberships"] == full["memberships"][:2]
    assert page["by_role"] == full["by_role"]
    assert page["by_organization"] == full["by_organization"]


def test_workspace_memberships_keeps_orphan_memberships_with_zero_counts(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client)
    _seed_member(client, org, user)
    # Drop the user from the authoritative USERS store: the feed keeps the
    # membership with a fallback avatar, but the overview can no longer resolve it.
    _store = client.app.state.store
    _store.delete("users", str(user.id))

    feed = _feed(client).json()
    assert feed["total"] == 1
    body = _board(client).json()
    assert body["total"] == 1
    row = _row(body, org.id, user.id)
    assert row["avatar_url"] is None
    assert row["counts"] == {"projects": 0, "conversations": 0, "comments": 0, "presence": 0}
    assert body["by_role"] == _stats(client).json()["by_role"]


def test_workspace_memberships_is_derived_live_from_the_store(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client)
    assert _board(client).json()["total"] == 0

    _seed_member(client, org, user)
    body = _board(client).json()
    assert body["total"] == 1
    assert _row(body, org.id, user.id)["role"] == "member"

    client.app.state.store.delete("members", f"{org.id}:{user.id}")
    body = _board(client).json()
    assert body["total"] == 0
    assert body["memberships"] == []


def test_workspace_memberships_invalid_inputs_use_shared_422(client):
    _clear(client)
    for params in (
        {"limit": "many"},
        {"org_id": "not-a-uuid"},
        {"role": "not-a-role"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422, response.text
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
