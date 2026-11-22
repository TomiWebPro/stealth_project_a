"""Authoritative user/account calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from .conftest import PREFIX
from .test_user_stats import _clear, _seed_member, _seed_org, _seed_user

_KEYS = {
    "days",
    "total",
    "total_users",
    "total_memberships",
    "with_avatar",
    "by_avatar",
    "newest_user_at",
    "generated_at",
}
_AVATARS = [{"avatar": "with_avatar", "users": 0}, {"avatar": "without_avatar", "users": 0}]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/users/calendar", params=params)


def _avatar_counts(entries):
    return [(entry["avatar"], entry["users"]) for entry in entries]


def _nonzero_avatars(entries):
    return [(entry["avatar"], entry["users"]) for entry in entries if entry["users"] > 0]


def test_user_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_users"] == 0
    assert body["total_memberships"] == 0
    assert body["with_avatar"] == 0
    assert body["by_avatar"] == _AVATARS
    assert body["newest_user_at"] is None
    assert body["generated_at"]


def test_user_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    # Day 1: two accounts, one with an avatar. Day 2: one account, no avatar.
    _seed_user(client, created_at=_DAY_1, avatar_url="https://cdn/a.png")
    _seed_user(client, created_at=_DAY_1)
    _seed_user(client, created_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_avatar"}
    assert _nonzero_avatars(body["days"][0]["by_avatar"]) == [("with_avatar", 1), ("without_avatar", 1)]
    assert _nonzero_avatars(body["days"][1]["by_avatar"]) == [("without_avatar", 1)]
    # Each day's buckets partition its account count; whole-scope buckets partition
    # the account total.
    assert sum(row["users"] for row in body["days"][0]["by_avatar"]) == body["days"][0]["count"]
    assert sum(row["users"] for row in body["by_avatar"]) == body["total_users"]

    assert body["total"] == 2
    assert body["total_users"] == 3
    assert body["with_avatar"] == 1
    assert _avatar_counts(body["by_avatar"]) == [("with_avatar", 1), ("without_avatar", 2)]

    # The calendar agrees with the authoritative feed/stats it derives from.
    feed = client.get(f"{PREFIX}/users/feed").json()
    stats = client.get(f"{PREFIX}/users/stats").json()
    assert body["total_users"] == feed["total"] == stats["total_users"]
    assert body["with_avatar"] == stats["with_avatar"]
    assert body["newest_user_at"] == feed["items"][0]["created_at"]


def test_user_calendar_org_scope_narrows_only_memberships(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    user = _seed_user(client, created_at=now, avatar_url="https://cdn/a.png")
    o1 = _seed_org(client, name="One")
    o2 = _seed_org(client, name="Two")
    _seed_member(client, o1.id, role="owner")
    _seed_member(client, o1.id, role="member")
    _seed_member(client, o2.id, role="admin")

    scoped = _calendar(client, org_id=o1.id)
    assert scoped.status_code == 200
    body = scoped.json()
    # Account identity metrics stay global even with an org scope.
    assert body["total_users"] == 1
    assert body["with_avatar"] == 1
    assert body["newest_user_at"] == user.created_at.isoformat().replace("+00:00", "Z")
    assert body["total_memberships"] == 2
    assert body["total_memberships"] == client.get(
        f"{PREFIX}/users/stats", params={"org_id": str(o1.id)}
    ).json()["total_memberships"]

    # An unknown but well-formed org yields a zero-filled membership total while
    # account metrics stay global, matching /users/stats?org_id= semantics.
    missing = _calendar(client, org_id=str(uuid4())).json()
    assert missing["total_users"] == 1
    assert missing["with_avatar"] == 1
    assert missing["total_memberships"] == 0

    all_body = _calendar(client).json()
    assert all_body["total_memberships"] == 3
    assert all_body["total_users"] == 1


def test_user_calendar_limit_bounds_active_days_not_totals(client):
    _clear(client)
    _seed_user(client, created_at=_DAY_1)
    _seed_user(client, created_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert body["total"] == 2
    assert body["total_users"] == 2
    assert _avatar_counts(body["by_avatar"]) == [("with_avatar", 0), ("without_avatar", 2)]


def test_user_calendar_ignores_orphan_and_malformed_members(client):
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
    orphan["_org_id"] = str(uuid4())
    client.app.state.store.put(Collections.MEMBERS, f"orphan:{uuid4()}", orphan)

    malformed = Member(
        user_id=uuid4(),
        email=f"{uuid4()}@example.com",
        display_name="Bad org",
        role="admin",
        joined_at=utcnow(),
    ).model_dump(mode="json")
    malformed["_org_id"] = "not-a-uuid"
    client.app.state.store.put(Collections.MEMBERS, f"bad:{uuid4()}", malformed)

    body = _calendar(client).json()
    assert body["total_memberships"] == 1
    assert body["total_memberships"] == client.get(f"{PREFIX}/users/stats").json()[
        "total_memberships"
    ]


def test_user_calendar_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _calendar(client).json()["total_users"] == 0

    first = _seed_user(client, created_at=_DAY_1)
    assert _calendar(client).json()["total_users"] == 1

    client.app.state.store.delete(Collections.USERS, str(first.id))
    assert _calendar(client).json()["total_users"] == 0
    assert _calendar(client).json()["newest_user_at"] is None


def test_user_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"org_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_user_calendar_literal_route_wins_over_user_id_overview(client):
    _clear(client)
    user = _seed_user(client)

    calendar = _calendar(client)
    assert calendar.status_code == 200
    assert set(calendar.json()) == _KEYS

    overview = client.get(f"{PREFIX}/users/{user.id}/overview")
    assert overview.status_code == 200
    assert overview.json()["user_id"] == str(user.id)
