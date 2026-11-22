"""Authoritative orchestration-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX
from .test_orchestration_stats import _clear, _project, _seed_plan, _seed_run

_KEYS = {
    "counts",
    "by_stage",
    "by_project",
    "recent_items",
    "newest_plan_at",
    "newest_run_at",
    "generated_at",
}
_STAGES = ["plan", "resolve", "submit", "await", "collect", "done"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/orchestration/overview", params=params)


def test_orchestration_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["counts"] == {"plans": 0, "runs": 0, "steps": 0, "jobs_linked": 0}
    assert body["by_stage"] == [{"stage": stage, "count": 0} for stage in _STAGES]
    assert body["by_project"] == []
    assert body["recent_items"] == []
    assert body["newest_plan_at"] is None
    assert body["newest_run_at"] is None
    assert body["generated_at"]


def test_orchestration_overview_agrees_with_stats_and_feed(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    project = _project(client, "Orchestration")["id"]
    plan1 = _seed_plan(client, project, step_count=2, created_at=now - timedelta(hours=3))
    plan2 = _seed_plan(client, project, step_count=1, created_at=now - timedelta(hours=1))
    _seed_run(client, plan1.plan_id, stage="plan", job_ids=[uuid4()], created_at=now - timedelta(hours=3))
    _seed_run(client, plan1.plan_id, stage="done", created_at=now - timedelta(hours=2))
    _seed_run(client, plan2.plan_id, stage="submit", job_ids=[uuid4()], created_at=now - timedelta(hours=1))

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/orchestration/stats").json()
    feed = client.get(f"{PREFIX}/orchestration/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /orchestration/stats.
    assert body["counts"] == {
        "plans": stats["total_plans"],
        "runs": stats["total_runs"],
        "steps": stats["total_steps"],
        "jobs_linked": stats["total_jobs_linked"],
    }
    assert body["by_stage"] == stats["by_stage"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_plan_at"] == stats["newest_plan_at"]
    assert body["newest_run_at"] == stats["newest_run_at"]
    assert body["counts"] == {"plans": 2, "runs": 3, "steps": 3, "jobs_linked": 2}

    # recent_items is the bounded newest-first page from /orchestration/feed.
    assert [item["id"] for item in body["recent_items"]] == [
        item["id"] for item in feed["items"][:2]
    ]
    # The feed item shape is reused verbatim, not re-invented here.
    assert set(body["recent_items"][0]) == set(feed["items"][0])


def test_orchestration_overview_project_scope_and_unknown_project(client):
    _clear(client)
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    first_plan = _seed_plan(client, first, step_count=2)
    _seed_run(client, first_plan.plan_id, stage="plan", job_ids=[uuid4()])
    second_plan = _seed_plan(client, second, step_count=1)
    _seed_run(client, second_plan.plan_id, stage="done")

    scoped = _overview(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"plans": 1, "runs": 1, "steps": 2, "jobs_linked": 1}
    assert body["by_project"] == [{"project_id": first, "plans": 1, "runs": 1}]
    assert all(item["project_id"] == first for item in body["recent_items"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(
        f"{PREFIX}/orchestration/stats", params={"project_id": first}
    ).json()
    assert body["by_stage"] == stats["by_stage"]
    assert body["newest_plan_at"] == stats["newest_plan_at"]

    unknown = _overview(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_orchestration_overview_recent_limit_bounds_only_recent_page(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    project = _project(client)["id"]
    plan = _seed_plan(client, project, step_count=1, created_at=now - timedelta(hours=2))
    _seed_run(client, plan.plan_id, stage="plan", created_at=now - timedelta(hours=1))

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_items"]) == 1
    # Totals and the whole-scope breakdowns are never bounded by the page.
    assert body["counts"] == {"plans": 1, "runs": 1, "steps": 1, "jobs_linked": 0}
    assert body["by_stage"] == [
        {"stage": "plan", "count": 1},
        {"stage": "resolve", "count": 0},
        {"stage": "submit", "count": 0},
        {"stage": "await", "count": 0},
        {"stage": "collect", "count": 0},
        {"stage": "done", "count": 0},
    ]
    # Recency still describes the whole scope, not the bounded page.
    assert body["newest_plan_at"]
    assert body["newest_run_at"]


def test_orchestration_overview_kind_narrows_only_recent_page(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    project = _project(client)["id"]
    _seed_plan(client, project, step_count=1, created_at=now - timedelta(hours=2))
    plan = _seed_plan(client, project, step_count=1, created_at=now - timedelta(hours=1))
    _seed_run(client, plan.plan_id, stage="plan", created_at=now - timedelta(minutes=30))

    body = _overview(client, kind="run").json()
    assert [item["kind"] for item in body["recent_items"]] == ["run"]
    # Counts/breakdowns/recency still describe the whole scope.
    assert body["counts"]["plans"] == 2
    assert body["counts"]["runs"] == 1
    assert body["newest_plan_at"]

    plans_only = _overview(client, kind="plan").json()
    assert [item["kind"] for item in plans_only["recent_items"]] == ["plan", "plan"]
    assert plans_only["counts"] == body["counts"]


def test_orchestration_overview_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)["id"]

    assert _overview(client).json()["counts"]["plans"] == 0

    plan = _seed_plan(client, project, step_count=1)
    first = _overview(client).json()
    assert first["counts"]["plans"] == 1
    assert len(first["recent_items"]) == 1

    _seed_run(client, plan.plan_id, stage="plan")
    second = _overview(client).json()
    assert second["counts"]["runs"] == 1
    assert len(second["recent_items"]) == 2

    # Removing everything empties the snapshot again.
    _clear(client)
    after = _overview(client).json()
    assert after["counts"] == {"plans": 0, "runs": 0, "steps": 0, "jobs_linked": 0}
    assert after["recent_items"] == []
    assert after["newest_plan_at"] is None


def test_orchestration_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
        {"kind": "not-a-kind"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
