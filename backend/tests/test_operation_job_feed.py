"""Authoritative per-operation job feed endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"operation_id", "items", "total", "generated_at"}
_ITEM_KEYS = {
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
}


def _feed(client, operation_id="text-to-image", **params):
    return client.get(f"{PREFIX}/operations/{operation_id}/jobs", params=params)


def _project(client, name="Operation Feed Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()["id"]


def _seed_job(
    client,
    project_id,
    *,
    status="queued",
    operation_id="text-to-image",
    progress=0.0,
    attempt=1,
    created_at=None,
    started_at=None,
    finished_at=None,
):
    """Write a Job straight to the authoritative store with deterministic timing."""
    from app.schemas.common import utcnow
    from app.schemas.operation import Job
    from app.storage.base import Collections

    now = utcnow()
    job = Job(
        id=uuid4(),
        project_id=project_id,
        operation_id=operation_id,
        schema_version="1.0.0",
        status=status,
        progress=progress,
        attempt=attempt,
        created_by=uuid4(),
        created_at=created_at or now,
        started_at=started_at,
        finished_at=finished_at,
    )
    client.app.state.store.put(Collections.JOBS, str(job.id), job.model_dump(mode="json"))
    return job


def _sorted_desc(items):
    return items == sorted(
        items,
        key=lambda item: (item["created_at"], item["job_id"]),
        reverse=True,
    )


def test_operation_job_feed_unknown_operation_uses_shared_404(client):
    response = _feed(client, operation_id="not-a-real-operation")
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "operation_not_found"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_operation_job_feed_empty_is_zero_filled(client):
    client.app.state.store.clear()

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["operation_id"] == "text-to-image"
    assert body["total"] == 0
    assert body["items"] == []
    assert body["generated_at"]


def test_operation_job_feed_is_newest_first_and_excludes_other_operations(client):
    from app.schemas.common import utcnow

    client.app.state.store.clear()
    project_id = _project(client, "Alpha")
    now = utcnow()

    older = _seed_job(
        client,
        project_id,
        status="succeeded",
        operation_id="text-to-image",
        progress=1.0,
        attempt=2,
        created_at=now - timedelta(hours=2),
        started_at=now - timedelta(hours=2) + timedelta(seconds=5),
        finished_at=now - timedelta(hours=2) + timedelta(seconds=30),
    )
    newer = _seed_job(
        client,
        project_id,
        status="running",
        operation_id="text-to-image",
        progress=0.4,
        created_at=now,
    )
    # Jobs for other operations must not leak into this operation's feed.
    _seed_job(client, project_id, status="queued", operation_id="text-to-text")
    _seed_job(client, project_id, status="failed", operation_id="lora-train")

    body = _feed(client).json()
    assert set(body) == _KEYS
    assert body["operation_id"] == "text-to-image"
    assert body["total"] == 2
    items = body["items"]
    assert len(items) == 2
    assert _sorted_desc(items)
    assert [item["job_id"] for item in items] == [str(newer.id), str(older.id)]
    assert set(items[0]) == _ITEM_KEYS
    assert items[0]["operation_id"] == "text-to-image"
    assert items[0]["status"] == "running"
    assert items[0]["project_name"] == "Alpha"
    assert items[0]["started_at"] is None and items[0]["finished_at"] is None
    by_id = {item["job_id"]: item for item in items}
    assert by_id[str(older.id)]["status"] == "succeeded"
    assert by_id[str(older.id)]["progress"] == 1.0
    assert by_id[str(older.id)]["attempt"] == 2
    assert by_id[str(older.id)]["started_at"] and by_id[str(older.id)]["finished_at"]


def test_operation_job_feed_status_filter_narrows_derivation(client):
    client.app.state.store.clear()
    project_id = _project(client)
    queued = _seed_job(client, project_id, status="queued", operation_id="text-to-image")
    running = _seed_job(client, project_id, status="running", operation_id="text-to-image")
    _seed_job(client, project_id, status="succeeded", operation_id="text-to-image")

    queued_feed = _feed(client, status="queued").json()
    assert queued_feed["total"] == 1
    assert [item["job_id"] for item in queued_feed["items"]] == [str(queued.id)]
    assert queued_feed["items"][0]["status"] == "queued"

    running_feed = _feed(client, status="running").json()
    assert running_feed["total"] == 1
    assert [item["job_id"] for item in running_feed["items"]] == [str(running.id)]

    assert _feed(client).json()["total"] == 3


def test_operation_job_feed_project_scope_narrows_derivation(client):
    client.app.state.store.clear()
    p1 = _project(client, "Alpha")
    p2 = _project(client, "Beta")
    scoped_job = _seed_job(client, p1, operation_id="text-to-image")
    _seed_job(client, p2, operation_id="text-to-image")

    scoped = _feed(client, project_id=p1).json()
    assert scoped["total"] == 1
    assert [item["job_id"] for item in scoped["items"]] == [str(scoped_job.id)]
    assert scoped["items"][0]["project_name"] == "Alpha"
    assert _feed(client).json()["total"] == 2
    assert _feed(client, project_id=p2).json()["total"] == 1


def test_operation_job_feed_total_agrees_with_execution_stats_and_job_feed(client):
    client.app.state.store.clear()
    project_id = _project(client)
    _seed_job(client, project_id, status="queued", operation_id="text-to-image")
    _seed_job(client, project_id, status="running", operation_id="text-to-image")
    _seed_job(client, project_id, status="succeeded", operation_id="text-to-image")

    feed = _feed(client).json()
    stats = client.get(f"{PREFIX}/operations/text-to-image/stats").json()
    op_jobs = [
        item
        for item in client.get(f"{PREFIX}/jobs/feed").json()["items"]
        if item["operation_id"] == "text-to-image"
    ]
    assert feed["total"] == stats["total"] == 3
    assert feed["total"] == len(op_jobs)


def test_operation_job_feed_limit_bounds_page_but_not_total(client):
    client.app.state.store.clear()
    project_id = _project(client)
    for _ in range(4):
        _seed_job(client, project_id, operation_id="text-to-image")

    body = _feed(client, limit=2).json()
    assert body["total"] == 4
    assert len(body["items"]) == 2
    assert _sorted_desc(body["items"])


def test_operation_job_feed_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    client.app.state.store.clear()
    project_id = _project(client)
    assert _feed(client).json()["total"] == 0

    seeded = _seed_job(client, project_id, operation_id="text-to-image")
    second = _feed(client).json()
    assert second["total"] == 1
    assert second["items"][0]["job_id"] == str(seeded.id)

    client.app.state.store.delete(Collections.JOBS, str(seeded.id))
    assert _feed(client).json()["total"] == 0


def test_operation_job_feed_unknown_project_uses_shared_404(client):
    client.app.state.store.clear()
    response = _feed(client, project_id=uuid4())
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_operation_job_feed_malformed_project_id_uses_shared_422(client):
    response = _feed(client, project_id="not-a-uuid")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_operation_job_feed_invalid_status_uses_shared_422(client):
    response = _feed(client, status="not-a-status")
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_operation_job_feed_invalid_limit_uses_shared_422(client):
    for bad_limit in (0, 201):
        response = _feed(client, limit=bad_limit)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
