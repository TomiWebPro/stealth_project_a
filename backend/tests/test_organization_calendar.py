"""Authoritative organization calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_organizations",
    "by_activity",
    "newest_organization_at",
    "generated_at",
}
_ACTIVITIES = ["active", "empty"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, path="orgs", **params):
    return client.get(f"{PREFIX}/{path}/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_org(client, *, name="Calendar Org", created_at=None):
    from app.schemas.auth import Organization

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


def _seed_member(client, org_id, *, user_id=None):
    from app.schemas.auth import Member

    member = Member(
        user_id=user_id or uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Member",
        role="member",
        joined_at=utcnow(),
    )
    document = member.model_dump(mode="json")
    document["_org_id"] = str(org_id)
    client.app.state.store.put(
        Collections.MEMBERS, f"{org_id}:{member.user_id}", document
    )
    return member


def _activity_counts(entries):
    return [(entry["activity"], entry["organizations"]) for entry in entries]


def test_organization_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_organizations"] == 0
    assert _activity_counts(body["by_activity"]) == [(a, 0) for a in _ACTIVITIES]
    assert body["newest_organization_at"] is None
    assert body["generated_at"]


def test_organization_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    # Day 1: one org with a member (active) and one empty org.
    active_day1 = _seed_org(client, name="Active", created_at=_DAY_1)
    _seed_member(client, active_day1.id)
    _seed_org(client, name="Empty", created_at=_DAY_1)
    # Day 2: one empty org.
    _seed_org(client, name="Older", created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_activity"}
    assert _activity_counts(body["days"][0]["by_activity"]) == [
        ("active", 1),
        ("empty", 1),
    ]
    assert _activity_counts(body["days"][1]["by_activity"]) == [
        ("active", 0),
        ("empty", 1),
    ]
    assert body["total"] == 2
    assert body["total_organizations"] == 3
    assert _activity_counts(body["by_activity"]) == [
        ("active", 1),
        ("empty", 2),
    ]
    assert body["newest_organization_at"].startswith("2026-11-20T12:00:00")

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/orgs/feed").json()
    assert body["total_organizations"] == feed["total"]
    assert body["newest_organization_at"] == feed["items"][0]["created_at"]


def test_organization_calendar_alias_matches_canonical(client):
    _clear(client)
    org = _seed_org(client, created_at=_DAY_1)
    _seed_member(client, org.id)

    canonical = _calendar(client, path="orgs").json()
    alias = _calendar(client, path="organizations").json()
    # Both paths serve the same derivation; only the generated-at clock differs.
    canonical.pop("generated_at")
    alias.pop("generated_at")
    assert canonical == alias


def test_organization_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    _seed_org(client, created_at=_DAY_1)
    _seed_org(client, created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_organizations"] == 2
    assert _activity_counts(body["by_activity"]) == [
        ("active", 0),
        ("empty", 2),
    ]
    assert body["newest_organization_at"].startswith("2026-11-20T12:00:00")


def test_organization_calendar_is_derived_live(client):
    _clear(client)

    assert _calendar(client).json()["total_organizations"] == 0

    _seed_org(client, created_at=_DAY_1)
    first = _calendar(client).json()
    assert first["total_organizations"] == 1

    # A second organization on the same day increments the day count.
    _seed_org(client, created_at=_DAY_1)
    second = _calendar(client).json()
    assert second["total_organizations"] == 2
    assert [day["count"] for day in second["days"]] == [2]

    # Removing the underlying records empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_organizations"] == 0
    assert after["days"] == []
    assert after["newest_organization_at"] is None


def test_organization_calendar_orphan_member_excluded(client):
    _clear(client)
    org = _seed_org(client, created_at=_DAY_1)
    # A member with no valid _org_id discriminator is skipped by the feed join, so
    # the organization stays empty rather than becoming active.
    from app.schemas.auth import Member

    orphan = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Orphan",
        role="member",
        joined_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.MEMBERS, str(uuid4()), orphan.model_dump(mode="json")
    )

    body = _calendar(client).json()
    assert body["total_organizations"] == 1
    assert _activity_counts(body["by_activity"]) == [("active", 0), ("empty", 1)]
    assert org.id is not None


def test_organization_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
