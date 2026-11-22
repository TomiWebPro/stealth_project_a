"""Authoritative upload-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_upload_stats import _clear, _complete, _project, _ticket


_KEYS = {
    "counts",
    "by_status",
    "by_project",
    "recent_uploads",
    "newest_upload_at",
    "generated_at",
}
_COUNT_KEYS = {"total_tickets", "pending", "completed", "bytes_uploaded"}
_ITEM_KEYS = {
    "upload_id",
    "project_id",
    "project_name",
    "filename",
    "content_type",
    "status",
    "declared_size",
    "size_bytes",
    "created_at",
    "expires_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/uploads/overview", params=params)


def test_upload_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_tickets": 0,
        "pending": 0,
        "completed": 0,
        "bytes_uploaded": 0,
    }
    assert body["by_status"] == [
        {"status": "pending", "count": 0},
        {"status": "complete", "count": 0},
    ]
    assert body["by_project"] == []
    assert body["recent_uploads"] == []
    assert body["newest_upload_at"] is None
    assert body["generated_at"]


def test_upload_domain_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    p1 = _project(client, "One")["id"]
    p2 = _project(client, "Two")["id"]

    t1 = _ticket(client, p1, "a.png", size=4)
    _ticket(client, p1, "b.png", size=8)
    t3 = _ticket(client, p2, "c.png", size=16)
    # Two completed tickets with distinct actual byte counts; one left pending.
    _complete(client, t1, content=b"1234")  # 4 bytes
    _complete(client, t3, content=b"0123456789abcdef")  # 16 bytes

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/uploads/stats").json()
    feed = client.get(f"{PREFIX}/uploads/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /uploads/stats.
    assert body["counts"] == {
        "total_tickets": stats["total_tickets"],
        "pending": stats["pending"],
        "completed": stats["completed"],
        "bytes_uploaded": stats["bytes_uploaded"],
    }
    assert body["counts"] == {
        "total_tickets": 3,
        "pending": 1,
        "completed": 2,
        "bytes_uploaded": 20,
    }
    assert body["by_status"] == stats["by_status"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_upload_at"] == stats["newest_upload_at"]

    # recent_uploads is the bounded newest-first page from /uploads/feed.
    assert [item["upload_id"] for item in body["recent_uploads"]] == [
        item["upload_id"] for item in feed["items"][:1]
    ]
    assert set(body["recent_uploads"][0]) == _ITEM_KEYS


def test_upload_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    p1 = _project(client, "Scoped")["id"]
    p2 = _project(client, "Other")["id"]
    _ticket(client, p1, "a.png", size=4)
    _ticket(client, p1, "b.png", size=8)
    _ticket(client, p2, "c.png", size=16)

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {
        "total_tickets": 2,
        "pending": 2,
        "completed": 0,
        "bytes_uploaded": 0,
    }
    assert all(item["project_id"] == p1 for item in body["recent_uploads"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/uploads/stats", params={"project_id": p1}).json()
    assert body["counts"] == {
        "total_tickets": stats["total_tickets"],
        "pending": stats["pending"],
        "completed": stats["completed"],
        "bytes_uploaded": stats["bytes_uploaded"],
    }
    assert body["by_status"] == stats["by_status"]
    assert body["by_project"] == stats["by_project"]
    assert body["newest_upload_at"] == stats["newest_upload_at"]

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_upload_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _ticket(client, project, f"asset-{idx}.png", size=8)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_uploads"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_tickets"] == 3
    assert body["counts"]["pending"] == 3
    assert sum(entry["count"] for entry in body["by_status"]) == 3
    assert sum(entry["total"] for entry in body["by_project"]) == 3


def test_upload_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_tickets"] == 0

    project = _project(client, "Live")["id"]
    ticket = _ticket(client, project, "live.png", size=16)

    second = _overview(client).json()
    assert second["counts"] == {
        "total_tickets": 1,
        "pending": 1,
        "completed": 0,
        "bytes_uploaded": 0,
    }
    assert len(second["recent_uploads"]) == 1
    assert second["recent_uploads"][0]["upload_id"] == ticket["upload_id"]
    assert second["recent_uploads"][0]["filename"] == "live.png"

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_tickets"] == 0
    assert after["recent_uploads"] == []
    assert after["newest_upload_at"] is None


def test_upload_domain_overview_validation_errors(client):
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
