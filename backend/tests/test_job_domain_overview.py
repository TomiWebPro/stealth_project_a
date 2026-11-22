"""Authoritative job-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_job_stats import _project, _seed_job

_KEYS = {
    "counts",
    "by_status",
    "by_operation",
    "recent_jobs",
    "generated_at",
}
_COUNT_KEYS = {
    "total",
    "in_flight",
    "completed",
    "success_rate",
    "average_duration_seconds",
}
_STATUSES = ["queued", "running", "succeeded", "failed", "canceled"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/jobs/overview", params=params)


def test_job_domain_overview_empty_store_is_zero_filled(client):
    client.app.state.store.clear()

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total": 0,
        "in_flight": 0,
        "completed": 0,
        "success_rate": 0.0,
        "average_duration_seconds": None,
    }
    assert body["by_status"] == [{"status": status, "count": 0} for status in _STATUSES]
    assert body["by_operation"] == []
    assert body["recent_jobs"] == []
    assert body["generated_at"]


def test_job_domain_overview_agrees_with_stats_and_feed(client):
    client.app.state.store.clear()
    project = _project(client, "Overview")["id"]
    _seed_job(client, project, status="succeeded", operation_id="text-to-text", duration_seconds=10)
    _seed_job(client, project, status="succeeded", operation_id="text-to-text", duration_seconds=10)
    _seed_job(client, project, status="failed", operation_id="text-to-image", duration_seconds=4)
    _seed_job(client, project, status="running", operation_id="image-to-video")
    _seed_job(client, project, status="queued", operation_id="upscale")
    _seed_job(client, project, status="canceled")

    response = _overview(client, recent_limit=3)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/jobs/stats").json()
    feed = client.get(f"{PREFIX}/jobs/feed").json()

    # Whole-scope counts and breakdowns agree with /jobs/stats.
    assert body["counts"] == {
        "total": stats["total"],
        "in_flight": stats["in_flight"],
        "completed": stats["completed"],
        "success_rate": stats["success_rate"],
        "average_duration_seconds": stats["average_duration_seconds"],
    }
    assert body["counts"] == {
        "total": 6,
        "in_flight": 2,
        "completed": 4,
        "success_rate": 0.667,
        "average_duration_seconds": 8.0,
    }
    assert body["by_status"] == stats["by_status"]
    assert body["by_operation"] == stats["by_operation"]

    # recent_jobs is the bounded newest-first page from /jobs/feed.
    assert [item["job_id"] for item in body["recent_jobs"]] == [
        item["job_id"] for item in feed["items"][:3]
    ]
    # The feed item shape is reused verbatim, not re-invented here.
    assert set(body["recent_jobs"][0]) == set(feed["items"][0])


def test_job_domain_overview_project_scope_and_unknown_project(client):
    first = _project(client, "First")["id"]
    second = _project(client, "Second")["id"]
    _seed_job(client, first, status="succeeded", duration_seconds=2)
    _seed_job(client, second, status="failed", duration_seconds=8)
    _seed_job(client, second, status="running")

    scoped = _overview(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"]["total"] == 1
    assert body["counts"]["average_duration_seconds"] == 2.0
    assert body["by_operation"][0]["operation_id"] == "text-to-text"
    assert all(item["project_id"] == first for item in body["recent_jobs"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/jobs/stats", params={"project_id": first}).json()
    assert body["by_status"] == stats["by_status"]
    assert body["by_operation"] == stats["by_operation"]
    assert body["counts"]["success_rate"] == stats["success_rate"]

    unknown = _overview(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_job_domain_overview_recent_limit_bounds_only_recent_page(client):
    client.app.state.store.clear()
    project = _project(client)["id"]
    _seed_job(client, project, status="succeeded", operation_id="text-to-text", duration_seconds=2)
    _seed_job(client, project, status="failed", operation_id="text-to-image", duration_seconds=6)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_jobs"]) == 1
    # Totals, breakdowns and timing signals are never bounded by the page.
    assert body["counts"] == {
        "total": 2,
        "in_flight": 0,
        "completed": 2,
        "success_rate": 0.5,
        "average_duration_seconds": 4.0,
    }
    assert {row["operation_id"] for row in body["by_operation"]} == {
        "text-to-text",
        "text-to-image",
    }


def test_job_domain_overview_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    client.app.state.store.clear()
    project = _project(client)["id"]

    first = _overview(client).json()
    assert first["counts"]["total"] == 0

    live = _seed_job(client, project, status="queued")
    second = _overview(client).json()
    assert second["counts"]["total"] == 1
    assert second["counts"]["in_flight"] == 1
    assert len(second["recent_jobs"]) == 1
    assert second["recent_jobs"][0]["job_id"] == str(live.id)

    # Derivation reflects job mutations live: no rebuild or second index.
    client.app.state.store.put(
        Collections.JOBS,
        str(live.id),
        {**live.model_dump(mode="json"), "status": "succeeded"},
    )
    third = _overview(client).json()
    assert third["counts"]["total"] == 1
    assert third["counts"]["in_flight"] == 0
    assert third["counts"]["completed"] == 1
    assert third["counts"]["success_rate"] == 1.0

    client.app.state.store.clear()
    after = _overview(client).json()
    assert after["counts"]["total"] == 0
    assert after["recent_jobs"] == []


def test_job_domain_overview_validation_errors(client):
    client.app.state.store.clear()
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
