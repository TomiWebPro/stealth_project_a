"""Authoritative workspace job-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"jobs", "total", "by_status", "generated_at"}
_ROW_KEYS = {
    "job_id",
    "project_id",
    "project_name",
    "operation_id",
    "status",
    "progress",
    "attempt",
    "created_by",
    "created_at",
    "started_at",
    "finished_at",
    "result",
    "error",
    "counts",
}
_COUNT_KEYS = {"events", "retries", "by_event_type"}
_STATUSES = ["queued", "running", "succeeded", "failed", "canceled"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/jobs", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _job(
    client,
    project_id,
    *,
    status="queued",
    operation_id="text-to-image",
    progress=0.0,
    attempt=1,
):
    """Write a Job straight to the authoritative store with deterministic timing."""
    from app.schemas.common import utcnow
    from app.schemas.operation import Job
    from app.storage.base import Collections

    job = Job(
        id=uuid4(),
        project_id=UUID(project_id),
        operation_id=operation_id,
        schema_version="1.0.0",
        status=status,
        progress=progress,
        attempt=attempt,
        created_by=uuid4(),
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.JOBS, str(job.id), job.model_dump(mode="json")
    )
    return job


def _event(client, job_id, seq, event_type="status", status="queued"):
    from app.schemas.common import utcnow
    from app.schemas.operation import JobEvent
    from app.storage.base import Collections

    event = JobEvent(
        type=event_type,
        job_id=UUID(str(job_id)),
        seq=seq,
        status=status,
        message="hello",
        timestamp=utcnow(),
    )
    client.app.state.store.put(
        Collections.JOB_EVENTS, f"{job_id}:{seq}", event.model_dump(mode="json")
    )


def test_workspace_jobs_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["jobs"] == []
    assert body["total"] == 0
    assert body["by_status"] == [{"status": current, "count": 0} for current in _STATUSES]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_jobs_rows_agree_with_single_job_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"], status="running", progress=0.4, attempt=2)
    _event(client, job.id, 0)
    _event(client, job.id, 1, event_type="progress")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["jobs"]) == 1
    row = body["jobs"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/jobs/{job.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert row["counts"]["events"] == 2
    assert row["status"] == "running"
    assert row["project_name"] == "Alpha"


def test_workspace_jobs_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    ids = [str(_job(client, project["id"]).id) for _ in range(4)]

    rows = _board(client).json()["jobs"]
    assert [row["job_id"] for row in rows] == [
        row["job_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["created_at"], str(row["job_id"])),
            reverse=True,
        )
    ]
    assert {row["job_id"] for row in rows} == set(ids)


def test_workspace_jobs_status_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    _job(client, project["id"], status="queued")
    _job(client, project["id"], status="queued")
    _job(client, project["id"], status="failed")

    all_body = _board(client).json()
    assert all_body["total"] == 3
    assert {bucket["status"]: bucket["count"] for bucket in all_body["by_status"]}["queued"] == 2

    queued = _board(client, status="queued").json()
    assert queued["total"] == 2
    assert {row["status"] for row in queued["jobs"]} == {"queued"}
    # Breakdowns describe the filtered scope, so the other status buckets are zero.
    assert {bucket["status"]: bucket["count"] for bucket in queued["by_status"]}["failed"] == 0
    assert sum(bucket["count"] for bucket in queued["by_status"]) == 2


def test_workspace_jobs_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_job = _job(client, alpha["id"])
    _job(client, beta["id"])

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["job_id"] for row in body["jobs"]] == [str(alpha_job.id)]
    assert body["jobs"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_status"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_jobs_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for _ in range(4):
        _job(client, project["id"])

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["jobs"]) == 2
    # Whole-scope counters are never bounded by the page.
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_status"]) == 4


def test_workspace_jobs_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"status": "paused"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_jobs_unfiltered_breakdown_agrees_with_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    _job(client, project["id"], status="succeeded")

    board = _board(client).json()
    stats = client.get(f"{PREFIX}/jobs/stats").json()
    assert board["total"] == stats["total"]
    assert board["by_status"] == stats["by_status"]
