"""Authoritative workspace orchestration-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_STAGES = ("plan", "resolve", "submit", "await", "collect", "done")
_KEYS = {"entries", "total", "by_stage", "generated_at"}
_ROW_KEYS = {
    "id",
    "kind",
    "plan_id",
    "run_id",
    "project_id",
    "project_name",
    "goal",
    "stage",
    "created_at",
    "plan_counts",
    "run_counts",
}
_PLAN_COUNT_KEYS = {"steps", "runs", "jobs_linked"}
_RUN_COUNT_KEYS = {"jobs_linked", "jobs_resolved", "plan_steps"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/orchestration", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/orchestration/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/orchestration/stats", params=params)


def _plan_overview(client, plan_id):
    return client.get(f"{PREFIX}/orchestration/plans/{plan_id}/overview")


def _run_overview(client, run_id):
    return client.get(f"{PREFIX}/orchestration/runs/{run_id}/overview")


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Orchestration Board Project"):
    from app.schemas.common import utcnow
    from app.schemas.auth import Project
    from app.storage.base import Collections

    now = utcnow()
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        description="A seeded project",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.PROJECTS, str(project.id), project.model_dump(mode="json")
    )
    return project


def _seed_plan(client, project_id, *, plan_id=None, created_at=None, step_count=1, goal="Seeded plan"):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import OrchestrationPlan, OrchestrationPlanStep
    from app.storage.base import Collections

    plan_id = plan_id or uuid4()
    plan = OrchestrationPlan(
        plan_id=plan_id,
        project_id=project_id,
        goal=goal,
        steps=[
            OrchestrationPlanStep(step_id=f"step_{i:02d}", operation_id="text-to-text")
            for i in range(1, step_count + 1)
        ],
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.ORCHESTRATION_PLANS, str(plan_id), plan.model_dump(mode="json")
    )
    return plan


def _seed_run(client, plan_id, *, run_id=None, stage="plan", job_ids=None, created_at=None):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import OrchestrationRun
    from app.storage.base import Collections

    run_id = run_id or uuid4()
    run = OrchestrationRun(
        run_id=run_id,
        plan_id=plan_id,
        stage=stage,
        job_ids=job_ids or [],
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.ORCHESTRATION_RUNS, str(run_id), run.model_dump(mode="json")
    )
    return run


def _row(body, kind, entry_id):
    return next(
        row for row in body["entries"] if row["kind"] == kind and row["id"] == str(entry_id)
    )


def test_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["entries"] == []
    assert body["total"] == 0
    assert [bucket["stage"] for bucket in body["by_stage"]] == list(_STAGES)
    assert all(bucket["count"] == 0 for bucket in body["by_stage"])
    assert body["generated_at"]


def test_board_rows_are_newest_first_with_joins_and_overview_counts(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    alpha = _project(client, name="Alpha")
    beta = _project(client, name="Beta")

    plan = _seed_plan(
        client, alpha.id, step_count=2, goal="Make a video",
        created_at=now - timedelta(hours=3),
    )
    run = _seed_run(
        client, plan.plan_id, stage="submit", job_ids=[uuid4(), uuid4()],
        created_at=now - timedelta(hours=2),
    )
    other_plan = _seed_plan(client, beta.id, step_count=1, created_at=now - timedelta(hours=1))

    body = _board(client).json()
    assert set(body) == _KEYS
    assert body["total"] == 3
    entries = body["entries"]
    assert len(entries) == 3
    assert entries == sorted(
        entries,
        key=lambda row: (row["created_at"], row["kind"], row["id"]),
        reverse=True,
    )

    for row in entries:
        assert set(row) == _ROW_KEYS
        assert row["project_name"] in {"Alpha", "Beta"}
        if row["kind"] == "plan":
            assert row["run_id"] is None
            assert row["stage"] is None
            assert row["plan_counts"] is not None
            assert row["run_counts"] is None
            assert set(row["plan_counts"]) == _PLAN_COUNT_KEYS
        else:
            assert row["run_id"] == row["id"]
            assert row["stage"] in _STAGES
            assert row["plan_counts"] is None
            assert row["run_counts"] is not None
            assert set(row["run_counts"]) == _RUN_COUNT_KEYS

    # Each row's counts agree with its canonical single-entry overview.
    plan_row = _row(body, "plan", plan.plan_id)
    plan_counts = _plan_overview(client, plan.plan_id).json()["counts"]
    assert plan_row["plan_counts"] == plan_counts
    assert plan_row["goal"] == "Make a video"
    assert plan_row["project_name"] == "Alpha"

    run_row = _row(body, "run", run.run_id)
    run_counts = _run_overview(client, run.run_id).json()["counts"]
    assert run_row["run_counts"] == run_counts
    assert run_row["stage"] == "submit"
    assert run_row["project_name"] == "Alpha"
    assert run_row["plan_id"] == str(plan.plan_id)

    assert _row(body, "plan", other_plan.plan_id)["project_name"] == "Beta"


def test_breakdown_agrees_with_stats(client):
    from app.schemas.common import utcnow

    _clear(client)
    project = _project(client)
    now = utcnow()
    plan = _seed_plan(client, project.id, created_at=now - timedelta(hours=2))
    _seed_run(client, plan.plan_id, stage="submit", created_at=now - timedelta(hours=1))
    _seed_run(client, plan.plan_id, stage="done", created_at=now)

    board = _board(client).json()
    stats = _stats(client).json()
    assert board["by_stage"] == stats["by_stage"]
    submit = next(bucket for bucket in board["by_stage"] if bucket["stage"] == "submit")
    done = next(bucket for bucket in board["by_stage"] if bucket["stage"] == "done")
    assert submit["count"] == 1
    assert done["count"] == 1


def test_limit_bounds_entries_only(client):
    from app.schemas.common import utcnow

    _clear(client)
    project = _project(client)
    now = utcnow()
    plan = _seed_plan(client, project.id, created_at=now - timedelta(hours=3))
    for offset, stage in ((2, "resolve"), (1, "submit"), (0, "done")):
        _seed_run(
            client, plan.plan_id, stage=stage,
            created_at=now - timedelta(hours=offset),
        )

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"] == 4
    assert len(page["entries"]) == 2
    assert page["entries"] == full["entries"][:2]
    assert page["by_stage"] == full["by_stage"]


def test_kind_filter_narrows_rows_and_total_only(client):
    from app.schemas.common import utcnow

    _clear(client)
    project = _project(client)
    now = utcnow()
    plan = _seed_plan(client, project.id, created_at=now - timedelta(hours=2))
    _seed_run(client, plan.plan_id, stage="submit", created_at=now - timedelta(hours=1))

    full = _board(client).json()
    plans = _board(client, kind="plan").json()
    runs = _board(client, kind="run").json()

    assert full["total"] == 2
    assert plans["total"] == 1
    assert runs["total"] == 1
    assert all(row["kind"] == "plan" for row in plans["entries"])
    assert all(row["kind"] == "run" for row in runs["entries"])
    # by_stage describes the whole scope, not just the filtered kind.
    assert plans["by_stage"] == runs["by_stage"] == full["by_stage"]


def test_project_scope_narrows_rows_total_and_breakdown(client):
    from app.schemas.common import utcnow

    _clear(client)
    alpha = _project(client, name="Alpha")
    beta = _project(client, name="Beta")
    now = utcnow()
    alpha_plan = _seed_plan(client, alpha.id, created_at=now - timedelta(hours=3))
    beta_plan = _seed_plan(client, beta.id, created_at=now - timedelta(hours=2))
    _seed_run(client, alpha_plan.plan_id, stage="plan", created_at=now - timedelta(hours=1))
    _seed_run(client, beta_plan.plan_id, stage="done", created_at=now)

    full = _board(client).json()
    scoped = _board(client, project_id=str(alpha.id)).json()
    scoped_feed = _feed(client, project_id=str(alpha.id)).json()
    scoped_stats = _stats(client, project_id=str(alpha.id)).json()

    assert full["total"] == 4
    assert scoped["total"] == scoped_feed["total"] == 2
    assert all(row["project_id"] == str(alpha.id) for row in scoped["entries"])
    assert scoped["by_stage"] == scoped_stats["by_stage"]


def test_orphan_runs_are_excluded(client):
    from app.schemas.common import utcnow

    _clear(client)
    project = _project(client)
    plan = _seed_plan(client, project.id, created_at=utcnow() - timedelta(hours=1))
    _seed_run(client, plan.plan_id, stage="plan")
    # A run whose plan is missing cannot be attributed and is excluded.
    _seed_run(client, uuid4(), stage="done")

    body = _board(client).json()
    assert body["total"] == 2  # project's plan + its attributed run
    assert all(row["plan_id"] == str(plan.plan_id) for row in body["entries"])


def test_board_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)

    body = _board(client).json()
    assert body["total"] == 0

    plan = _seed_plan(client, project.id)
    body = _board(client).json()
    assert body["total"] == 1
    assert _row(body, "plan", plan.plan_id)["goal"] == "Seeded plan"

    run = _seed_run(client, plan.plan_id, stage="resolve")
    body = _board(client).json()
    assert body["total"] == 2
    assert _row(body, "run", run.run_id)["stage"] == "resolve"

    client.app.state.store.delete("orchestration_runs", str(run.run_id))
    body = _board(client).json()
    assert body["total"] == 1
    assert all(row["kind"] != "run" for row in body["entries"])


def test_unknown_project_uses_shared_404(client):
    _clear(client)
    _project(client)

    response = _board(client, project_id=str(uuid4()))
    assert response.status_code == 404, response.text
    assert set(response.json()) == {"error"}
    error = response.json()["error"]
    assert error["code"]
    assert error["message"]
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_invalid_inputs_use_shared_422(client):
    _clear(client)
    for params in (
        {"limit": "many"},
        {"project_id": "not-a-uuid"},
        {"kind": "not-a-kind"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422, response.text
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
