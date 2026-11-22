"""Authoritative collaboration-calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_signals",
    "by_kind",
    "newest_signal_at",
    "generated_at",
}
_KINDS = ["presence", "comment"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_1_EARLY = datetime(2026, 11, 20, 9, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/collaboration/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, key, model):
    client.app.state.store.put(collection, key, model.model_dump(mode="json"))
    return model


def _project(client, *, name="Calendar Project"):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = utcnow()
    project_id = uuid4()
    return _put(
        client,
        Collections.PROJECTS,
        str(project_id),
        Project(
            id=project_id,
            org_id=uuid4(),
            name=name,
            created_by=uuid4(),
            created_at=now,
            updated_at=now,
        ),
    )


def _comment(client, project_id, occurred_at, *, body="A comment"):
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        asset_id=None,
        author_id=uuid4(),
        body=body,
        created_at=occurred_at,
    )
    return _put(client, Collections.COMMENTS, str(comment.id), comment)


def _presence(client, project_id, occurred_at, *, user_id=None, state="online"):
    from app.schemas.orchestration import Presence
    from app.storage.base import Collections

    user_id = user_id or uuid4()
    presence = Presence(
        user_id=user_id,
        project_id=project_id,
        state=state,
        last_seen_at=occurred_at,
    )
    return _put(client, Collections.PRESENCE, f"{project_id}:{user_id}", presence)


def _kind_counts(entries):
    return [(entry["kind"], entry["count"]) for entry in entries]


def test_collaboration_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_signals"] == 0
    assert _kind_counts(body["by_kind"]) == [(kind, 0) for kind in _KINDS]
    assert body["newest_signal_at"] is None
    assert body["generated_at"]


def test_collaboration_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    p1 = _project(client, name="P1")
    _presence(client, p1.id, _DAY_1)
    _comment(client, p1.id, _DAY_1_EARLY)
    _comment(client, p1.id, _DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_kind"}
    assert _kind_counts(body["days"][0]["by_kind"]) == [
        ("presence", 1),
        ("comment", 1),
    ]
    assert body["total"] == 2
    assert body["total_signals"] == 3
    assert _kind_counts(body["by_kind"]) == [
        ("presence", 1),
        ("comment", 2),
    ]
    assert body["newest_signal_at"].startswith("2026-11-20T12:00:00")

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/collaboration/feed").json()
    assert body["total_signals"] == feed["total"]
    assert body["newest_signal_at"] == feed["items"][0]["occurred_at"]


def test_collaboration_calendar_project_and_signal_filters(client):
    _clear(client)
    p1 = _project(client, name="P1")
    p2 = _project(client, name="P2")
    _presence(client, p1.id, _DAY_1)
    _comment(client, p2.id, _DAY_2)

    # A signal filter narrows items and the whole-scope breakdown together.
    comments = _calendar(client, signal="comment").json()
    assert comments["total_signals"] == 1
    assert _kind_counts(comments["by_kind"]) == [
        ("presence", 0),
        ("comment", 1),
    ]

    # A project scope narrows the same derivation.
    scoped = _calendar(client, project_id=str(p1.id)).json()
    assert scoped["total_signals"] == 1
    assert [day["date"] for day in scoped["days"]] == ["2026-11-20"]
    assert _kind_counts(scoped["by_kind"]) == [
        ("presence", 1),
        ("comment", 0),
    ]


def test_collaboration_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    p1 = _project(client, name="P1")
    _presence(client, p1.id, _DAY_1)
    _comment(client, p1.id, _DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_signals"] == 2
    assert _kind_counts(body["by_kind"]) == [
        ("presence", 1),
        ("comment", 1),
    ]
    assert body["newest_signal_at"].startswith("2026-11-20T12:00:00")


def test_collaboration_calendar_is_derived_live(client):
    _clear(client)

    assert _calendar(client).json()["total_signals"] == 0

    p1 = _project(client, name="P1")
    first = _calendar(client).json()
    assert first["total_signals"] == 0  # projects alone are not collaboration signals

    _presence(client, p1.id, _DAY_1)
    second = _calendar(client).json()
    assert second["total_signals"] == 1
    assert [day["count"] for day in second["days"]] == [1]

    # A comment on the same day increments the day count.
    _comment(client, p1.id, _DAY_1_EARLY)
    third = _calendar(client).json()
    assert third["total_signals"] == 2
    assert [day["count"] for day in third["days"]] == [2]

    # Removing the underlying records empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_signals"] == 0
    assert after["days"] == []
    assert after["newest_signal_at"] is None


def test_collaboration_calendar_unknown_project_uses_404_envelope(client):
    _clear(client)
    response = _calendar(client, project_id=str(uuid4()))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "project_not_found"
    assert response.headers["X-Request-ID"]


def test_collaboration_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"signal": "not-a-signal"},
        {"project_id": "not-a-uuid"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
