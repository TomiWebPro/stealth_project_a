"""Authoritative retry-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from app.storage.base import Collections

from .conftest import PREFIX
from .test_retry_stats import _cancel, _clear, _job, _project, _retry, _retried_job

_KEYS = {
    "counts",
    "by_status",
    "by_project",
    "recent_retries",
    "newest_retry_at",
    "generated_at",
}
_COUNT_KEYS = {"total_retries", "total_jobs"}
_ITEM_KEYS = {
    "job_id",
    "project_id",
    "project_name",
    "operation_id",
    "status",
    "attempt",
    "retries",
    "retried_at",
}
_STATUSES = ["queued", "running", "succeeded", "failed", "canceled"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/retries/overview", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/retries/stats", params=params).json()


def _feed(client, **params):
    return client.get(f"{PREFIX}/retries/feed", params=params).json()


def test_retry_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _retried_job(client, p1, "a", "b")
    _retried_job(client, p1, "c")
    _retried_job(client, p2, "d")

    response = _overview(client, recent_limit=3)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS

    stats = _stats(client)
    feed = _feed(client, limit=50)
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert body["by_status"] == stats["by_status"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_retry_at"] == stats["newest_retry_at"]

    # recent_retries is the bounded deterministic page from /retries/feed.
    assert [row["job_id"] for row in body["recent_retries"]] == [
        row["job_id"] for row in feed["items"][:3]
    ]
    assert all(set(row) == _ITEM_KEYS for row in body["recent_retries"])

    # Whole-scope counts are never bounded by the page and agree with both views.
    # The ledger counts accepted retries (4); the feed counts distinct jobs (3).
    assert body["counts"]["total_jobs"] == feed["total"]
    assert sum(row["retries"] for row in feed["items"]) == body["counts"]["total_retries"]
    assert sum(bucket["jobs"] for bucket in body["by_status"]) == feed["total"]
    assert sum(row["retries"] for row in body["by_project"]) == body["counts"]["total_retries"]
    assert sum(row["jobs"] for row in body["by_project"]) == body["counts"]["total_jobs"]


def test_retry_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)
    body = _overview(client).json()

    assert body["counts"] == {"total_retries": 0, "total_jobs": 0}
    assert [entry["status"] for entry in body["by_status"]] == _STATUSES
    assert all(entry["jobs"] == 0 for entry in body["by_status"])
    assert body["by_project"] == []
    assert body["recent_retries"] == []
    assert body["newest_retry_at"] is None
    assert body["generated_at"]


def test_retry_domain_overview_project_scope_narrows_both_views(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _retried_job(client, p1, "a", "b")
    _retried_job(client, p2, "c")

    scoped = _overview(client, project_id=p1, recent_limit=50).json()
    scoped_stats = _stats(client, project_id=p1)
    scoped_feed = _feed(client, project_id=p1, limit=50)
    assert scoped["counts"] == {key: scoped_stats[key] for key in _COUNT_KEYS}
    assert scoped["counts"] == {"total_retries": 2, "total_jobs": 1}
    assert scoped["by_status"] == scoped_stats["by_status"]
    assert scoped["by_project"] == scoped_stats["by_project"]
    assert [row["project_id"] for row in scoped["by_project"]] == [p1]
    assert [row["job_id"] for row in scoped["recent_retries"]] == [
        row["job_id"] for row in scoped_feed["items"]
    ]
    assert all(row["project_id"] == p1 for row in scoped["recent_retries"])
    assert scoped["newest_retry_at"] == scoped_stats["newest_retry_at"]

    other = _overview(client, project_id=p2).json()
    assert other["counts"] == {"total_retries": 1, "total_jobs": 1}
    assert [row["project_id"] for row in other["by_project"]] == [p2]

    global_body = _overview(client).json()
    assert global_body["counts"] == {"total_retries": 3, "total_jobs": 2}


def test_retry_domain_overview_recent_limit_bounds_only_the_page(client):
    _clear(client)
    p = _project(client)["id"]
    _retried_job(client, p, "a")
    _retried_job(client, p, "b")
    _retried_job(client, p, "c")

    stats = _stats(client)
    full = _overview(client, recent_limit=50).json()
    page = _overview(client, recent_limit=1).json()

    assert len(page["recent_retries"]) == 1
    assert page["recent_retries"] == full["recent_retries"][:1]
    # Totals, breakdowns and recency stay whole-scope.
    assert page["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert page["counts"] == full["counts"]
    assert page["by_status"] == full["by_status"]
    assert page["by_project"] == full["by_project"]
    assert page["newest_retry_at"] == full["newest_retry_at"]


def test_retry_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    p = _project(client)["id"]
    job_id = _job(client, p)["id"]  # seed a job explicitly so it can be removed below
    assert _overview(client).json()["counts"]["total_retries"] == 0

    _cancel(client, job_id)
    _retry(client, job_id, "k1")
    first = _overview(client).json()
    assert first["counts"] == {"total_retries": 1, "total_jobs": 1}
    assert [row["job_id"] for row in first["recent_retries"]] == [job_id]

    _cancel(client, job_id)
    _retry(client, job_id, "k2")
    second = _overview(client).json()
    assert second["counts"] == {"total_retries": 2, "total_jobs": 1}
    assert second["recent_retries"][0]["retries"] == 2

    # Removing the job removes its retries from every view.
    client.app.state.store.delete(Collections.JOBS, job_id)
    after = _overview(client).json()
    assert after["counts"] == {"total_retries": 0, "total_jobs": 0}
    assert after["recent_retries"] == []
    assert after["newest_retry_at"] is None


def test_retry_domain_overview_literal_route_wins_over_nested_detail(client):
    _clear(client)
    p = _project(client)["id"]
    job_id = _retried_job(client, p, "a")

    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The nested single-retry route still resolves a real job id.
    detail = client.get(f"{PREFIX}/retries/{job_id}/overview")
    assert detail.status_code == 200
    assert "counts" in detail.json()


def test_retry_domain_overview_validation_errors(client):
    _clear(client)
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]

    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
        {"project_id": uuid4(), "recent_limit": 0},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
