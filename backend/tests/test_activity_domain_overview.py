"""Authoritative activity-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_activity_stats import (
    _asset,
    _clear,
    _comment,
    _job,
    _project,
)


_KEYS = {
    "counts",
    "by_kind",
    "by_project",
    "recent_events",
    "newest_event_at",
    "generated_at",
}
_COUNT_KEYS = {"total_events", "total_participants"}
_KIND_KEYS = {"kind", "count"}
_PROJECT_KEYS = {"project_id", "events", "participants"}
_EVENT_KEYS = {"id", "kind", "project_id", "actor_id", "label", "detail", "timestamp", "tone"}


def _overview(client, **params):
    return client.get(f"{PREFIX}/activity/overview", params=params)


def _seed_one_project(client):
    """Create one asset, one publish, one job and one comment in a project."""
    project = _project(client, "Overview Project")
    asset = _asset(client, project["id"], "Frame", provenance={"operation_id": "frame-generation"})
    published = _asset(client, project["id"], "Deliverable")
    publisher = str(uuid4())
    patched = client.patch(
        f"{PREFIX}/assets/{published['id']}",
        json={
            "metadata": {
                "publish_receipt": {"comment": "v1 sign-off", "publisher": publisher}
            }
        },
    )
    assert patched.status_code == 200
    job = _job(client, project["id"])
    comment = _comment(client, project["id"])
    return project, asset, published, job, comment


def test_activity_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_events": 0, "total_participants": 0}
    assert body["by_kind"] == [
        {"kind": kind, "count": 0} for kind in ("asset", "publish", "job", "comment")
    ]
    assert body["by_project"] == []
    assert body["recent_events"] == []
    assert body["newest_event_at"] is None
    assert body["generated_at"]


def test_activity_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    _seed_one_project(client)

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/activity/stats").json()
    feed = client.get(f"{PREFIX}/activity").json()

    # Whole-scope counts, breakdowns and recency agree with /activity/stats.
    assert body["counts"] == {
        "total_events": stats["total_events"],
        "total_participants": stats["total_participants"],
    }
    assert body["counts"]["total_events"] == 5  # 2 assets + publish + job + comment
    assert body["by_kind"] == stats["by_kind"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_event_at"] == stats["newest_event_at"]

    # by_kind is zero-filled over the four canonical kinds and sums to the total.
    assert [row["kind"] for row in body["by_kind"]] == ["asset", "publish", "job", "comment"]
    assert {row["kind"]: row["count"] for row in body["by_kind"]} == {
        "asset": 2,
        "publish": 1,
        "job": 1,
        "comment": 1,
    }
    assert sum(row["count"] for row in body["by_kind"]) == body["counts"]["total_events"]
    assert all(set(row) == _KIND_KEYS for row in body["by_kind"])
    assert all(set(row) == _PROJECT_KEYS for row in body["by_project"])

    # recent_events is the bounded newest-first page from /activity, and the
    # recency signal is whole-scope (unbounded by the page).
    assert [event["id"] for event in body["recent_events"]] == [
        event["id"] for event in feed["events"][:2]
    ]
    assert all(set(event) == _EVENT_KEYS for event in body["recent_events"])
    assert body["newest_event_at"] == feed["events"][0]["timestamp"]


def test_activity_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    scoped = _project(client, "Scoped")["id"]
    other = _project(client, "Other")["id"]
    _asset(client, scoped, "scoped-asset")
    _job(client, scoped)
    _asset(client, other, "other-asset")
    _comment(client, other, "not in scope")

    response = _overview(client, project_id=scoped)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/activity/stats", params={"project_id": scoped}).json()
    feed = client.get(f"{PREFIX}/activity", params={"project_id": scoped}).json()
    assert body["counts"] == {
        "total_events": stats["total_events"],
        "total_participants": stats["total_participants"],
    }
    assert body["by_kind"] == stats["by_kind"]
    assert body["by_project"] == stats["by_project"]
    assert [row["project_id"] for row in body["by_project"]] == [scoped]
    assert [event["id"] for event in body["recent_events"]] == [
        event["id"] for event in feed["events"]
    ]
    assert all(event["project_id"] == scoped for event in body["recent_events"])
    # Other project's events never leak into the scoped snapshot.
    assert body["counts"]["total_events"] == 2

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_activity_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _asset(client, project, f"asset-{idx}")
    _job(client, project)
    _comment(client, project)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_events"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_events"] == 5
    assert sum(row["count"] for row in body["by_kind"]) == 5
    assert sum(row["events"] for row in body["by_project"]) == 5
    # Recency is whole-scope, not just the bounded page.
    assert body["newest_event_at"] == body["recent_events"][0]["timestamp"]


def test_activity_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_events"] == 0

    project = _project(client, "Live")["id"]
    _asset(client, project, "live")

    second = _overview(client).json()
    assert second["counts"]["total_events"] == 1
    assert {row["kind"]: row["count"] for row in second["by_kind"]}["asset"] == 1
    assert len(second["recent_events"]) == 1
    assert second["newest_event_at"] == second["recent_events"][0]["timestamp"]

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_events"] == 0
    assert after["recent_events"] == []
    assert after["newest_event_at"] is None


def test_activity_domain_overview_validation_errors(client):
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
