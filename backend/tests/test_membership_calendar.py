"""Authoritative membership calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_memberships",
    "by_role",
    "newest_membership_at",
    "generated_at",
}
_ROLES = ["owner", "admin", "member", "viewer"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/memberships/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_org(client, *, name="Calendar Org"):
    from app.schemas.auth import Organization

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


def _seed_member(client, org_id, *, role="member", joined_at=None, user_id=None):
    from app.schemas.auth import Member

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


def _role_counts(entries):
    return [(entry["role"], entry["members"]) for entry in entries]


def test_membership_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_memberships"] == 0
    assert _role_counts(body["by_role"]) == [(role, 0) for role in _ROLES]
    assert body["newest_membership_at"] is None
    assert body["generated_at"]


def test_membership_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    org = _seed_org(client)
    # Day 1: two memberships of different roles.
    _seed_member(client, org.id, role="owner", joined_at=_DAY_1)
    _seed_member(client, org.id, role="member", joined_at=_DAY_1)
    # Day 2: one membership.
    _seed_member(client, org.id, role="admin", joined_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_role"}
    assert _role_counts(body["days"][0]["by_role"]) == [
        ("owner", 1),
        ("admin", 0),
        ("member", 1),
        ("viewer", 0),
    ]
    assert body["total"] == 2
    assert body["total_memberships"] == 3
    assert _role_counts(body["by_role"]) == [
        ("owner", 1),
        ("admin", 1),
        ("member", 1),
        ("viewer", 0),
    ]
    assert body["newest_membership_at"].startswith("2026-11-20T12:00:00")

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/memberships/feed").json()
    assert body["total_memberships"] == feed["total"]
    assert body["newest_membership_at"] == feed["items"][0]["joined_at"]


def test_membership_calendar_org_scope_and_role_filter(client):
    _clear(client)
    first = _seed_org(client, name="First")
    second = _seed_org(client, name="Second")
    _seed_member(client, first.id, role="owner", joined_at=_DAY_1)
    _seed_member(client, first.id, role="viewer", joined_at=_DAY_2)
    _seed_member(client, second.id, role="admin", joined_at=_DAY_1)

    scoped = _calendar(client, org_id=first.id)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_memberships"] == 2
    assert body["total"] == 2
    assert _role_counts(body["by_role"]) == [
        ("owner", 1),
        ("admin", 0),
        ("member", 0),
        ("viewer", 1),
    ]

    # A role filter narrows items and the whole-scope breakdown together.
    filtered = _calendar(client, role="owner").json()
    assert filtered["total_memberships"] == 1
    assert _role_counts(filtered["by_role"]) == [
        ("owner", 1),
        ("admin", 0),
        ("member", 0),
        ("viewer", 0),
    ]

    # An unknown-but-valid org yields a zero-filled 200, matching the feed/stats.
    unknown = _calendar(client, org_id=uuid4())
    assert unknown.status_code == 200
    assert unknown.json()["total_memberships"] == 0
    assert unknown.json()["days"] == []


def test_membership_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    org = _seed_org(client)
    _seed_member(client, org.id, role="owner", joined_at=_DAY_1)
    _seed_member(client, org.id, role="member", joined_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_memberships"] == 2
    assert _role_counts(body["by_role"]) == [
        ("owner", 1),
        ("admin", 0),
        ("member", 1),
        ("viewer", 0),
    ]
    assert body["newest_membership_at"].startswith("2026-11-20T12:00:00")


def test_membership_calendar_is_derived_live(client):
    _clear(client)
    org = _seed_org(client)

    assert _calendar(client).json()["total_memberships"] == 0

    _seed_member(client, org.id, role="owner", joined_at=_DAY_1)
    first = _calendar(client).json()
    assert first["total_memberships"] == 1

    # A second membership on the same day increments the day count.
    _seed_member(client, org.id, role="admin", joined_at=_DAY_1)
    second = _calendar(client).json()
    assert second["total_memberships"] == 2
    assert [day["count"] for day in second["days"]] == [2]

    # Removing the underlying records empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_memberships"] == 0
    assert after["days"] == []
    assert after["newest_membership_at"] is None


def test_membership_calendar_malformed_documents_excluded(client):
    _clear(client)
    org = _seed_org(client)
    _seed_member(client, org.id, role="owner", joined_at=_DAY_1)
    # A malformed membership document (missing _org_id discriminator) is skipped.
    from app.schemas.auth import Member

    orphan = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Orphan",
        role="viewer",
        joined_at=_DAY_2,
    )
    client.app.state.store.put(
        Collections.MEMBERS, str(uuid4()), orphan.model_dump(mode="json")
    )

    body = _calendar(client).json()
    assert body["total_memberships"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]


def test_membership_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"org_id": "not-a-uuid"},
        {"role": "not-a-role"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
