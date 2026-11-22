"""Authoritative orchestration calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_items",
    "by_kind",
    "newest_item_at",
    "generated_at",
}
_KINDS = ["plan", "run"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/orchestration/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Orchestration Calendar Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _seed_plan(client, project_id, *, when, goal="Seeded plan"):
    """Write an OrchestrationPlan with a pinned UTC creation time."""
    from app.schemas.orchestration import OrchestrationPlan, OrchestrationPlanStep
    from app.storage.base import Collections

    plan_id = uuid4()
    plan = OrchestrationPlan(
        plan_id=plan_id,
        project_id=project_id,
        goal=goal,
        steps=[OrchestrationPlanStep(step_id="step_00", operation_id="text-to-text")],
        created_at=when,
    )
    client.app.state.store.put(
        Collections.ORCHESTRATION_PLANS, str(plan_id), plan.model_dump(mode="json")
    )
    return plan


def _seed_run(client, plan_id, *, when, stage="plan"):
    """Write an OrchestrationRun with a pinned UTC creation time."""
    from app.schemas.orchestration import OrchestrationRun
    from app.storage.base import Collections

    run_id = uuid4()
    run = OrchestrationRun(
        run_id=run_id,
        plan_id=plan_id,
        stage=stage,
        job_ids=[],
        created_at=when,
    )
    client.app.state.store.put(
        Collections.ORCHESTRATION_RUNS, str(run_id), run.model_dump(mode="json")
    )
    return run


def _kind_counts(entries):
    return [(entry["kind"], entry["count"]) for entry in entries]


def test_orchestration_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_items"] == 0
    assert _kind_counts(body["by_kind"]) == [(k, 0) for k in _KINDS]
    assert body["newest_item_at"] is None
    assert body["generated_at"]


def test_orchestration_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _project(client)
    plan_a = _seed_plan(client, project["id"], when=_DAY_1)
    plan_b = _seed_plan(client, project["id"], when=_DAY_2)
    # Day 1: a plan and a run (of the first plan).
    _seed_run(client, plan_a.plan_id, when=_DAY_1)
    # Day 2: one plan.
    # (plan_b already pinned to day 2.)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_kind"}
    assert _kind_counts(body["days"][0]["by_kind"]) == [("plan", 1), ("run", 1)]
    assert _kind_counts(body["days"][1]["by_kind"]) == [("plan", 1), ("run", 0)]
    assert body["total"] == 2
    assert body["total_items"] == 3
    assert _kind_counts(body["by_kind"]) == [("plan", 2), ("run", 1)]

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/orchestration/feed").json()
    assert body["total_items"] == feed["total"]
    assert body["newest_item_at"] == feed["items"][0]["created_at"]


def test_orchestration_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    plan_a = _seed_plan(client, first, when=_DAY_1)
    plan_b = _seed_plan(client, second, when=_DAY_2)
    _seed_run(client, plan_b.plan_id, when=_DAY_2)

    scoped = _calendar(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_items"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _kind_counts(body["by_kind"]) == [("plan", 1), ("run", 0)]

    unknown = _calendar(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_orchestration_calendar_kind_filter(client):
    _clear(client)
    project = _project(client)["id"]
    plan = _seed_plan(client, project, when=_DAY_1)
    _seed_run(client, plan.plan_id, when=_DAY_2)

    plans = _calendar(client, kind="plan").json()
    assert plans["total_items"] == 1
    assert _kind_counts(plans["by_kind"]) == [("plan", 1), ("run", 0)]

    runs = _calendar(client, kind="run").json()
    assert runs["total_items"] == 1
    assert _kind_counts(runs["by_kind"]) == [("plan", 0), ("run", 1)]
    assert [day["date"] for day in runs["days"]] == ["2026-11-19"]


def test_orchestration_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    project = _project(client)["id"]
    _seed_plan(client, project, when=_DAY_1)
    _seed_plan(client, project, when=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_items"] == 2
    assert _kind_counts(body["by_kind"]) == [("plan", 2), ("run", 0)]
    assert body["newest_item_at"].startswith("2026-11-20T12:00:00")


def test_orchestration_calendar_is_derived_live_and_excludes_orphan_runs(client):
    _clear(client)
    project = _project(client)["id"]

    assert _calendar(client).json()["total_items"] == 0

    plan = _seed_plan(client, project, when=_DAY_1)
    first = _calendar(client).json()
    assert first["total_items"] == 1

    # A run on the same day increments the day count and adds a run bucket.
    _seed_run(client, plan.plan_id, when=_DAY_1)
    second = _calendar(client).json()
    assert second["total_items"] == 2
    assert [day["count"] for day in second["days"]] == [2]
    assert _kind_counts(second["by_kind"]) == [("plan", 1), ("run", 1)]

    # A run whose plan no longer exists is excluded, matching the feed/stats.
    orphan_run_id = uuid4()
    from app.schemas.orchestration import OrchestrationRun
    from app.storage.base import Collections

    orphan = OrchestrationRun(
        run_id=orphan_run_id,
        plan_id=uuid4(),
        stage="plan",
        job_ids=[],
        created_at=_DAY_1,
    )
    client.app.state.store.put(
        Collections.ORCHESTRATION_RUNS,
        str(orphan_run_id),
        orphan.model_dump(mode="json"),
    )
    third = _calendar(client).json()
    assert third["total_items"] == 2
    assert _kind_counts(third["by_kind"]) == [("plan", 1), ("run", 1)]

    # Removing everything empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_items"] == 0
    assert after["days"] == []
    assert after["newest_item_at"] is None


def test_orchestration_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
        {"kind": "not-a-kind"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
