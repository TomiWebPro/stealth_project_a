"""Authoritative workspace organization-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.auth import Member, Organization, Project, User
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_ROLES = ("owner", "admin", "member", "viewer")
_KEYS = {"organizations", "total", "by_role", "generated_at"}
_ROW_KEYS = {"org_id", "name", "slug", "created_at", "counts", "by_role"}
_COUNT_KEYS = {"members", "projects"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/organizations", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_org(client, *, name="Org", created_at=None):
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


def _seed_user(client, *, name="User"):
    user = User(
        id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name=name,
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.USERS, str(user.id), user.model_dump(mode="json")
    )
    return user


def _seed_member(
    client, org_id, user_id, *, role="member", malformed=False, key_suffix=""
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
    client.app.state.store.put(
        Collections.MEMBERS, f"{org_id}:{user_id}{key_suffix}", document
    )
    return member


def _seed_project(client, org_id, *, created_by=None):
    now = utcnow()
    project = Project(
        id=uuid4(),
        org_id=org_id,
        name=f"Project {uuid4()}",
        description=None,
        created_by=created_by or uuid4(),
        created_at=now,
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.PROJECTS, str(project.id), project.model_dump(mode="json")
    )
    return project


def test_workspace_organizations_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["organizations"] == []
    assert body["total"] == 0
    assert [bucket["role"] for bucket in body["by_role"]] == list(_ROLES)
    assert all(bucket["members"] == 0 for bucket in body["by_role"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_organizations_rows_agree_with_single_org_overview(client):
    _clear(client)
    org = _seed_org(client, name="Studio Org")
    user = _seed_user(client)
    _seed_member(client, org.id, user.id, role="owner")
    _seed_project(client, org.id)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["organizations"]) == 1
    row = body["organizations"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    assert row["counts"]["members"] == 1
    assert row["counts"]["projects"] == 1

    overview = client.get(f"{PREFIX}/orgs/{org.id}/overview").json()
    for key in ("org_id", "name", "slug", "created_at", "counts", "by_role"):
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_organizations_newest_first_with_deterministic_tie_break(client):
    _clear(client)
    now = utcnow()
    older = _seed_org(client, name="Older", created_at=now - timedelta(hours=2))
    newer = _seed_org(client, name="Newer", created_at=now)

    body = _board(client).json()
    assert [row["org_id"] for row in body["organizations"]] == [
        str(newer.id),
        str(older.id),
    ]
    assert len({row["org_id"] for row in body["organizations"]}) == body["total"] == 2


def test_workspace_organizations_same_timestamp_ties_by_org_id(client):
    _clear(client)
    first = _seed_org(client, name="First")
    second = _seed_org(client, name="Second")
    for org in (first, second):
        doc = client.app.state.store.get(Collections.ORGANIZATIONS, str(org.id))
        doc["created_at"] = "2026-01-01T00:00:00+00:00"
        client.app.state.store.put(Collections.ORGANIZATIONS, str(org.id), doc)

    ids = [row["org_id"] for row in _board(client).json()["organizations"]]
    assert ids == sorted(ids, reverse=True)


def test_workspace_organizations_by_role_agrees_with_stats(client):
    _clear(client)
    org = _seed_org(client)
    users = [_seed_user(client, name=f"U{i}") for i in range(4)]
    _seed_member(client, org.id, users[0].id, role="owner")
    _seed_member(client, org.id, users[1].id, role="member")
    _seed_member(client, org.id, users[2].id, role="member")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/orgs/stats").json()
    assert body["by_role"] == stats["by_role"]
    assert sum(bucket["members"] for bucket in body["by_role"]) == 3
    assert [bucket["role"] for bucket in body["by_role"]] == list(_ROLES)


def test_workspace_organizations_org_scope_narrows_only_by_role(client):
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

    # Organization list, total and per-row breakdowns stay global, like /orgs/feed.
    assert body["total"] == all_body["total"] == 2
    assert body["organizations"] == all_body["organizations"]
    by_org = {row["org_id"]: row for row in body["organizations"]}
    assert [b["members"] for b in by_org[str(org_a.id)]["by_role"]] == [1, 0, 0, 0]
    assert [b["members"] for b in by_org[str(org_b.id)]["by_role"]] == [0, 0, 0, 1]

    # Only by_role narrows, matching /orgs/stats?org_id=.
    stats = client.get(f"{PREFIX}/orgs/stats", params={"org_id": str(org_a.id)}).json()
    assert body["by_role"] == stats["by_role"]
    assert sum(bucket["members"] for bucket in body["by_role"]) == 1
    assert [b for b in body["by_role"] if b["role"] == "owner"][0]["members"] == 1


def test_workspace_organizations_unknown_org_yields_zero_filled_role_breakdown(client):
    _clear(client)
    _seed_org(client, name="Still Here")
    unknown = uuid4()

    body = _board(client, org_id=str(unknown)).json()
    assert body["total"] == 1
    assert body["organizations"]
    assert all(bucket["members"] == 0 for bucket in body["by_role"])


def test_workspace_organizations_malformed_and_orphan_members_are_skipped(client):
    _clear(client)
    org = _seed_org(client)
    user = _seed_user(client, name="Clean")
    _seed_member(client, org.id, user.id, role="admin", key_suffix="-valid")
    _seed_member(client, uuid4(), user.id, role="owner", key_suffix="-orphan-org")
    _seed_member(client, org.id, user.id, role="owner", malformed=True, key_suffix="-malformed")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/orgs/stats").json()
    assert body["by_role"] == stats["by_role"]
    assert [b for b in body["by_role"] if b["role"] == "admin"][0]["members"] == 1
    assert [b for b in body["by_role"] if b["role"] == "owner"][0]["members"] == 0
    # The row's per-org breakdown reuses the single-org overview, which reads
    # memberships through AuthRepository (orphan/malformed documents skipped).
    assert body["organizations"][0]["by_role"] == (
        client.get(f"{PREFIX}/orgs/{org.id}/overview").json()["by_role"]
    )
    assert [b["members"] for b in body["organizations"][0]["by_role"]] == [0, 1, 0, 0]


def test_workspace_organizations_total_agrees_with_feed(client):
    _clear(client)
    for index in range(3):
        _seed_org(client, name=f"Org{index}")

    assert _board(client).json()["total"] == _feed(client).json()["total"] == 3


def _feed(client, **params):
    return client.get(f"{PREFIX}/orgs/feed", params=params)


def test_workspace_organizations_limit_bounds_page_only(client):
    _clear(client)
    for index in range(4):
        _seed_org(client, name=f"Org{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["organizations"]) == 2
    assert body["total"] == 4
    assert sum(bucket["members"] for bucket in body["by_role"]) >= 0


def test_workspace_organizations_is_derived_live_from_the_store(client):
    _clear(client)
    assert _board(client).json()["total"] == 0

    org = _seed_org(client, name="Live")
    body = _board(client).json()
    assert body["total"] == 1
    assert body["organizations"][0]["org_id"] == str(org.id)

    client.app.state.store.delete(Collections.ORGANIZATIONS, str(org.id))
    assert _board(client).json()["total"] == 0


def test_workspace_organizations_invalid_filters_use_shared_422(client):
    _clear(client)
    _seed_org(client)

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
