"""Authoritative workspace retry-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_STATUSES = ("queued", "running", "succeeded", "failed", "canceled")
_KEYS = {"retries", "total", "by_status", "generated_at"}
_ROW_KEYS = {
    "job_id",
    "project_id",
    "project_name",
    "operation_id",
    "status",
    "attempt",
    "retries",
    "retried_at",
    "counts",
}
_COUNT_KEYS = {"project_retries", "project_jobs", "total_retries"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/retries", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _job(client, project_id, operation_id="text-to-image"):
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


def _retried_job(client, project_id, key, operation_id="text-to-image"):
    """Seed a job retried once via the authoritative write path."""
    job_id = _job(client, project_id, operation_id=operation_id)["id"]
    assert client.post(f"{PREFIX}/jobs/{job_id}/cancel").status_code == 200
    retried = client.post(
        f"{PREFIX}/jobs/{job_id}/retry", json={"idempotency_key": key}
    )
    assert retried.status_code == 200, retried.text
    return job_id


def test_workspace_retries_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["retries"] == []
    assert body["total"] == 0
    assert [bucket["status"] for bucket in body["by_status"]] == list(_STATUSES)
    assert all(bucket["jobs"] == 0 for bucket in body["by_status"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_retries_rows_agree_with_single_retry_overview(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    job_id = _retried_job(client, alpha["id"], "key-a")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["retries"]) == 1
    row = body["retries"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    overview = client.get(
        f"{PREFIX}/retries/{job_id}/overview", params={"recent_limit": 1}
    ).json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_retries_newest_first_with_unique_rows(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    for index in range(3):
        _retried_job(client, alpha["id"], f"key-{index}")

    body = _board(client).json()
    timestamps = [row["retried_at"] for row in body["retries"]]
    assert timestamps == sorted(timestamps, reverse=True)
    assert len({row["job_id"] for row in body["retries"]}) == body["total"] == 3


def test_workspace_retries_by_status_agrees_with_stats(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    for index in range(3):
        _retried_job(client, alpha["id"], f"key-{index}")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/retries/stats").json()
    assert body["total"] == stats["total_jobs"] == 3
    assert body["by_status"] == stats["by_status"]
    assert {bucket["status"]: bucket["jobs"] for bucket in body["by_status"]} == {
        "queued": 3,
        "running": 0,
        "succeeded": 0,
        "failed": 0,
        "canceled": 0,
    }
    assert sum(bucket["jobs"] for bucket in body["by_status"]) == body["total"]


def test_workspace_retries_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    _retried_job(client, alpha["id"], "alpha-key")
    _retried_job(client, beta["id"], "beta-key")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [(row["project_id"], row["project_name"]) for row in body["retries"]] == [
        (alpha["id"], "Alpha")
    ]
    assert sum(bucket["jobs"] for bucket in body["by_status"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_retries_status_filter_narrows_scope(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    for index in range(3):
        _retried_job(client, alpha["id"], f"key-{index}")

    matching = _board(client, status="queued")
    assert matching.status_code == 200, matching.text
    body = matching.json()
    assert body["total"] == 3
    assert [row["status"] for row in body["retries"]] == ["queued"] * 3

    empty = _board(client, status="succeeded")
    assert empty.status_code == 200, empty.text
    body = empty.json()
    assert body["total"] == 0
    assert body["retries"] == []
    assert all(bucket["jobs"] == 0 for bucket in body["by_status"])


def test_workspace_retries_limit_bounds_page_only(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    for index in range(3):
        _retried_job(client, alpha["id"], f"key-{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["retries"]) == 2
    assert body["total"] == 3
    assert sum(bucket["jobs"] for bucket in body["by_status"]) == 3


def test_workspace_retries_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"status": "not-a-status"},
        {"project_id": "not-a-uuid"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
