"""Authoritative collaboration-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX
from .test_collaboration_feed import _comment, _presence, _project

_KEYS = {
    "counts",
    "by_state",
    "by_project",
    "recent_signals",
    "newest_presence_at",
    "newest_comment_at",
    "generated_at",
}
_COUNT_KEYS = {"total_presence", "total_comments", "total_participants"}
_STATE_KEYS = {"state", "count"}
_PROJECT_KEYS = {"project_id", "comments", "presence"}
_SIGNAL_KEYS = {
    "signal_id",
    "signal",
    "project_id",
    "project_name",
    "actor_id",
    "state",
    "body",
    "asset_id",
    "occurred_at",
}
_STATES = ["online", "away", "offline"]


def _clear(client):
    client.app.state.store.clear()


def _overview(client, **params):
    return client.get(f"{PREFIX}/collaboration/overview", params=params)


def test_collaboration_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_presence": 0, "total_comments": 0, "total_participants": 0}
    assert body["by_state"] == [{"state": state, "count": 0} for state in _STATES]
    assert body["by_project"] == []
    assert body["recent_signals"] == []
    assert body["newest_presence_at"] is None
    assert body["newest_comment_at"] is None
    assert body["generated_at"]


def test_collaboration_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    project = _project(client, name="Overview Project")
    now = utcnow()
    # Distinct, deterministic recency so the newest-first page is unambiguous.
    presence = _presence(
        client, project.id, state="online", last_seen_at=now - timedelta(seconds=2)
    )
    comment = _comment(client, project.id, body="newest", created_at=now)
    _comment(client, project.id, body="older", created_at=now - timedelta(seconds=9))
    _presence(
        client, project.id, state="away", last_seen_at=now - timedelta(seconds=11)
    )

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/collaboration/stats").json()
    feed = client.get(f"{PREFIX}/collaboration/feed", params={"limit": 50}).json()

    # Whole-scope counts, breakdowns and recency agree with /collaboration/stats.
    assert body["counts"] == {
        "total_presence": stats["total_presence"],
        "total_comments": stats["total_comments"],
        "total_participants": stats["total_participants"],
    }
    assert body["counts"]["total_presence"] == 2
    assert body["counts"]["total_comments"] == 2
    assert body["by_state"] == stats["by_state"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_presence_at"] == stats["newest_presence_at"]
    assert body["newest_comment_at"] == stats["newest_comment_at"]

    # by_state is zero-filled over the three canonical states.
    assert [row["state"] for row in body["by_state"]] == _STATES
    assert all(set(row) == _STATE_KEYS for row in body["by_state"])
    assert all(set(row) == _PROJECT_KEYS for row in body["by_project"])

    # recent_signals is the bounded newest-first page from /collaboration/feed and
    # the recency signals are whole-scope (unbounded by the page).
    assert [row["signal_id"] for row in body["recent_signals"]] == [
        row["signal_id"] for row in feed["items"][:2]
    ]
    assert feed["items"][0]["signal_id"] == str(comment.id)
    assert all(set(row) == _SIGNAL_KEYS for row in body["recent_signals"])
    assert body["newest_comment_at"] == feed["items"][0]["occurred_at"]
    assert body["newest_presence_at"] == stats["newest_presence_at"]
    assert presence.last_seen_at.isoformat().replace("+00:00", "Z") == body[
        "newest_presence_at"
    ]


def test_collaboration_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    scoped = _project(client, name="Scoped").id
    other = _project(client, name="Other").id
    _comment(client, scoped, body="scoped comment")
    _presence(client, scoped, state="online")
    _comment(client, other, body="other comment")
    _comment(client, other, body="another other comment")
    _presence(client, other, state="offline")

    response = _overview(client, project_id=scoped)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/collaboration/stats", params={"project_id": scoped}).json()
    feed = client.get(f"{PREFIX}/collaboration/feed", params={"project_id": scoped}).json()
    assert body["counts"] == {
        "total_presence": stats["total_presence"],
        "total_comments": stats["total_comments"],
        "total_participants": stats["total_participants"],
    }
    assert body["by_state"] == stats["by_state"]
    assert body["by_project"] == stats["by_project"]
    assert [row["project_id"] for row in body["by_project"]] == [str(scoped)]
    assert [row["signal_id"] for row in body["recent_signals"]] == [
        row["signal_id"] for row in feed["items"]
    ]
    assert all(row["project_id"] == str(scoped) for row in body["recent_signals"])
    # The other project's signals never leak into the scoped snapshot.
    assert body["counts"]["total_presence"] == 1
    assert body["counts"]["total_comments"] == 1

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_collaboration_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, name="Page").id
    now = utcnow()
    for idx in range(3):
        _comment(
            client,
            project,
            body=f"comment-{idx}",
            created_at=now - timedelta(seconds=idx),
        )

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_signals"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_comments"] == 3
    assert body["by_project"][0]["comments"] == 3
    # Recency is whole-scope, not just the bounded page.
    assert body["newest_comment_at"] == body["recent_signals"][0]["occurred_at"]


def test_collaboration_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_comments"] == 0
    assert first["recent_signals"] == []

    project = _project(client, name="Live").id
    comment = _comment(client, project, body="live comment")

    second = _overview(client).json()
    assert second["counts"]["total_comments"] == 1
    assert second["by_project"][0]["project_id"] == str(project)
    assert len(second["recent_signals"]) == 1
    assert second["newest_comment_at"] == comment.created_at.isoformat().replace(
        "+00:00", "Z"
    )

    client.app.state.store.delete(Collections.COMMENTS, str(comment.id))
    after = _overview(client).json()
    assert after["counts"]["total_comments"] == 0
    assert after["recent_signals"] == []
    assert after["newest_comment_at"] is None


def test_collaboration_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
