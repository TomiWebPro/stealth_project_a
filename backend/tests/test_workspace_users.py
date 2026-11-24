"""Authoritative workspace user-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.auth import Member, Organization, User
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_ROLES = ("owner", "admin", "member", "viewer")
_KEYS = {"users", "total", "by_role", "generated_at"}
_ROW_KEYS = {
    "user_id",
    "email",
    "display_name",
    "avatar_url",
    "created_at",
    "counts",
    "memberships",
}
_COUNT_KEYS = {"organizations", "projects", "conversations", "comments", "presence"}
_MEMBER_KEYS = {"org_id", "org_name", "role", "joined_at"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/users", params=params)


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


def _seed_member(
    client, org_id, user_id, *, role="member", malformed=False, bad_doc=False, key_suffix=""
):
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
        Collections.MEMBERS, f"{org_id}:{user_id}{key_suffix}", document
    )
    return member


def test_workspace_users_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["users"] == []
    assert body["total"] == 0
    assert [bucket["role"] for bucket in body["by_role"]] == list(_ROLES)
    assert all(bucket["members"] == 0 for bucket in body["by_role"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_users_rows_agree_with_single_user_overview(client):
    _clear(client)
    user = _seed_user(client, name="Board", avatar_url="https://cdn/avatar.png")
    org = _seed_org(client, name="Studio Org")
    _seed_member(client, org.id, user.id, role="owner")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["users"]) == 1
    row = body["users"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    assert row["counts"]["organizations"] == 1
    assert len(row["memberships"]) == 1
    assert set(row["memberships"][0]) == _MEMBER_KEYS

    overview = client.get(f"{PREFIX}/users/{user.id}/overview").json()
    for key in ("user_id", "email", "display_name", "avatar_url", "created_at", "counts", "memberships"):
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_users_newest_first_with_deterministic_tie_break(client):
    _clear(client)
    now = utcnow()
    older = _seed_user(client, name="Older", created_at=now - timedelta(hours=2))
    newer = _seed_user(client, name="Newer", created_at=now)

    body = _board(client).json()
    assert [row["user_id"] for row in body["users"]] == [
        str(newer.id),
        str(older.id),
    ]
    assert len({row["user_id"] for row in body["users"]}) == body["total"] == 2


def test_workspace_users_same_timestamp_ties_by_user_id(client):
    _clear(client)
    first = _seed_user(client, name="First")
    second = _seed_user(client, name="Second")
    # Force identical timestamps for a deterministic id tie-break.
    for user, key in ((first, first.id), (second, second.id)):
        doc = client.app.state.store.get(Collections.USERS, str(key))
        doc["created_at"] = "2026-01-01T00:00:00+00:00"
        client.app.state.store.put(Collections.USERS, str(key), doc)

    ids = [row["user_id"] for row in _board(client).json()["users"]]
    assert ids == sorted(ids, reverse=True)


def test_workspace_users_by_role_agrees_with_stats(client):
    _clear(client)
    org = _seed_org(client)
    users = [_seed_user(client, name=f"U{i}") for i in range(4)]
    _seed_member(client, org.id, users[0].id, role="owner")
    _seed_member(client, org.id, users[1].id, role="member")
    _seed_member(client, org.id, users[2].id, role="member")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/users/stats").json()
    assert body["by_role"] == stats["by_role"]
    assert sum(bucket["members"] for bucket in body["by_role"]) == 3
    assert [bucket["role"] for bucket in body["by_role"]] == list(_ROLES)


def test_workspace_users_org_scope_narrows_only_by_role(client):
    _clear(client)
    org_a = _seed_org(client, name="A")
    org_b = _seed_org(client, name="B")
    user = _seed_user(client, name="Scoped")
    _seed_member(client, org_a.id, user.id, role="owner")
    _seed_member(client, org_b.id, user.id, role="viewer")

    all_body = _board(client).json()
    scoped = _board(client, org_id=str(org_a.id))
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()

    # Account list, total and per-row memberships stay global, like /users/feed.
    assert body["total"] == all_body["total"] == 1
    assert body["users"] == all_body["users"]
    assert {m["role"] for m in body["users"][0]["memberships"]} == {"owner", "viewer"}

    # Only by_role narrows, matching /users/stats?org_id=.
    stats = client.get(f"{PREFIX}/users/stats", params={"org_id": str(org_a.id)}).json()
    assert body["by_role"] == stats["by_role"]
    assert sum(bucket["members"] for bucket in body["by_role"]) == 1
    assert [b for b in body["by_role"] if b["role"] == "owner"][0]["members"] == 1


def test_workspace_users_unknown_org_yields_zero_filled_role_breakdown(client):
    _clear(client)
    _seed_user(client, name="Still Here")
    unknown = uuid4()

    body = _board(client, org_id=str(unknown)).json()
    assert body["total"] == 1
    assert body["users"]
    assert all(bucket["members"] == 0 for bucket in body["by_role"])


def test_workspace_users_malformed_and_orphan_members_are_skipped(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client, name="Clean")
    _seed_member(client, org.id, user.id, role="admin", key_suffix="-valid")
    _seed_member(client, uuid4(), user.id, role="owner", key_suffix="-orphan-org")
    _seed_member(client, org.id, uuid4(), role="viewer", key_suffix="-orphan-user")
    _seed_member(client, org.id, user.id, role="owner", bad_doc=True, key_suffix="-bad-doc")
    _seed_member(client, org.id, user.id, role="owner", malformed=True, key_suffix="-malformed")

    body = _board(client).json()
    # by_role reuses /users/stats, which counts every member of an existing org
    # (regardless of whether the referenced user exists) and skips malformed docs.
    stats = client.get(f"{PREFIX}/users/stats").json()
    assert body["by_role"] == stats["by_role"]
    assert [b for b in body["by_role"] if b["role"] == "admin"][0]["members"] == 1
    assert [b for b in body["by_role"] if b["role"] == "viewer"][0]["members"] == 1
    assert [b for b in body["by_role"] if b["role"] == "owner"][0]["members"] == 0
    # The row lists only parseable memberships that belong to the user: the valid
    # admin plus the owner whose org is missing (stable "Unknown organization"
    # fallback). The malformed/bad-doc documents are skipped entirely.
    memberships = body["users"][0]["memberships"]
    assert len(memberships) == 2
    assert {member["role"] for member in memberships} == {"admin", "owner"}
    assert sum(1 for member in memberships if member["org_name"] == "Unknown organization") == 1


def test_workspace_users_total_agrees_with_feed(client):
    _clear(client)
    for index in range(3):
        _seed_user(client, name=f"U{index}")

    assert _board(client).json()["total"] == _feed(client).json()["total"] == 3


def _feed(client, **params):
    return client.get(f"{PREFIX}/users/feed", params=params)


def test_workspace_users_limit_bounds_page_only(client):
    _clear(client)
    for index in range(4):
        _seed_user(client, name=f"U{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["users"]) == 2
    assert body["total"] == 4
    assert sum(bucket["members"] for bucket in body["by_role"]) >= 0


def test_workspace_users_is_derived_live_from_the_store(client):
    _clear(client)
    assert _board(client).json()["total"] == 0

    user = _seed_user(client, name="Live")
    body = _board(client).json()
    assert body["total"] == 1
    assert body["users"][0]["user_id"] == str(user.id)

    client.app.state.store.delete(Collections.USERS, str(user.id))
    assert _board(client).json()["total"] == 0


def test_workspace_users_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"org_id": "not-a-uuid"},
        {"limit": "many"},
        {"limit": 0},
        {"limit": 101},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
