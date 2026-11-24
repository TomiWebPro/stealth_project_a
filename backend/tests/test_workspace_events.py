"""Authoritative workspace event-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from app.schemas.common import utcnow
from app.schemas.operation import JobEvent
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"events", "total", "by_type", "generated_at"}
_ROW_KEYS = {
    "job_id",
    "seq",
    "type",
    "operation_id",
    "project_id",
    "project_name",
    "status",
    "progress",
    "message",
    "asset_id",
    "error",
    "timestamp",
    "counts",
}
_COUNT_KEYS = {"total", "by_type"}
_TYPES = ["status", "progress", "intermediate", "result", "error", "log"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/events", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _job(client, project_id, *, operation_id="text-to-image"):
    created = client.post(
        f"{PREFIX}/jobs",
        json={
            "operation_id": operation_id,
            "schema_version": "1.0.0",
            "project_id": project_id,
        },
    )
    assert created.status_code == 201, created.text
    return created.json()


def _clear_events(client):
    """Remove auto-emitted submit events so seeded counts are deterministic."""
    store = client.app.state.store
    for doc in list(store.all(Collections.JOB_EVENTS)):
        store.delete(Collections.JOB_EVENTS, f"{doc['job_id']}:{doc['seq']:012d}")


def _put_event(client, job_id, seq, event_type, *, timestamp=None, **fields):
    """Seed a fully-populated event directly into the authoritative store."""
    event = JobEvent(
        type=event_type,
        job_id=UUID(str(job_id)),
        seq=seq,
        timestamp=timestamp or utcnow(),
        **fields,
    )
    client.app.state.store.put(
        Collections.JOB_EVENTS,
        f"{job_id}:{seq:012d}",
        event.model_dump(mode="json"),
    )
    return event


def test_workspace_events_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["events"] == []
    assert body["total"] == 0
    assert body["by_type"] == [{"type": kind, "count": 0} for kind in _TYPES]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_events_rows_agree_with_single_event_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"], operation_id="image-to-video")
    _clear_events(client)
    _put_event(
        client,
        job["id"],
        3,
        "progress",
        status="running",
        progress=0.42,
        message="halfway",
        timestamp="2026-02-01T00:00:00+00:00",
    )

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["events"]) == 1
    row = body["events"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(
        f"{PREFIX}/jobs/{job['id']}/events/3/overview"
    ).json()
    assert row["job_id"] == job["id"]
    assert row["seq"] == 3
    assert row["operation_id"] == "image-to-video"
    assert row["project_name"] == "Alpha"
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_events_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"])
    _clear_events(client)
    for seq, when in (
        (0, "2026-01-01T00:00:00+00:00"),
        (1, "2026-03-01T00:00:00+00:00"),
        (2, "2026-02-01T00:00:00+00:00"),
    ):
        _put_event(client, job["id"], seq, "status", timestamp=when)

    rows = _board(client).json()["events"]
    assert [row["seq"] for row in rows] == [1, 2, 0]


def test_workspace_events_type_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"])
    _clear_events(client)
    _put_event(client, job["id"], 0, "status")
    _put_event(client, job["id"], 1, "error")
    _put_event(client, job["id"], 2, "error")

    all_body = _board(client).json()
    assert all_body["total"] == 3
    counts = {bucket["type"]: bucket["count"] for bucket in all_body["by_type"]}
    assert counts["status"] == 1 and counts["error"] == 2
    assert sum(bucket["count"] for bucket in all_body["by_type"]) == 3

    filtered = _board(client, type="error").json()
    assert filtered["total"] == 2
    assert all(row["type"] == "error" for row in filtered["events"])
    fcounts = {bucket["type"]: bucket["count"] for bucket in filtered["by_type"]}
    assert fcounts["status"] == 0 and fcounts["error"] == 2
    assert sum(bucket["count"] for bucket in filtered["by_type"]) == 2


def test_workspace_events_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_job = _job(client, alpha["id"])
    beta_job = _job(client, beta["id"])
    _clear_events(client)
    _put_event(client, alpha_job["id"], 0, "status")
    _put_event(client, beta_job["id"], 0, "status")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["job_id"] for row in body["events"]] == [alpha_job["id"]]
    assert body["events"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_type"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_events_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"])
    _clear_events(client)
    for seq in range(4):
        _put_event(client, job["id"], seq, "log")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["events"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_type"]) == 4


def test_workspace_events_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"type": "not-a-type"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_events_total_agrees_with_event_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    job = _job(client, project["id"])
    _clear_events(client)
    for seq, event_type in enumerate(("status", "progress", "error")):
        _put_event(client, job["id"], seq, event_type)

    board = _board(client).json()
    stats = client.get(f"{PREFIX}/events/stats").json()
    assert board["total"] == stats["total_events"]
    assert sum(bucket["count"] for bucket in board["by_type"]) == stats["total_events"]
