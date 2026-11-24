"""Authoritative workspace upload-board endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"uploads", "total", "by_status", "generated_at"}
_ROW_KEYS = {
    "upload_id",
    "project_id",
    "project_name",
    "filename",
    "content_type",
    "status",
    "declared_size",
    "size_bytes",
    "bytes_remaining",
    "progress",
    "expired",
    "created_at",
    "expires_at",
    "counts",
}
_COUNT_KEYS = {"project_tickets", "project_completed", "project_bytes_uploaded"}
_STATUSES = ["pending", "complete"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/uploads", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _ticket(
    client,
    project_id,
    *,
    filename="shot.png",
    content_type="image/png",
    declared_size=100,
    size_bytes=0,
    status="pending",
    created_at=None,
):
    """Write an UploadRecord straight to the authoritative store."""
    from datetime import datetime

    from app.schemas.common import utcnow
    from app.repositories.uploads import UploadRecord
    from app.storage.base import Collections

    created = datetime.fromisoformat(created_at) if created_at else utcnow()
    record = UploadRecord(
        upload_id=uuid4(),
        project_id=UUID(project_id),
        filename=filename,
        content_type=content_type,
        declared_size=declared_size,
        size_bytes=size_bytes,
        status=status,  # type: ignore[arg-type]
        created_at=created,
        expires_at=created + timedelta(minutes=15),
    )
    client.app.state.store.put(
        Collections.UPLOADS, str(record.upload_id), record.model_dump(mode="json")
    )
    return record


def test_workspace_uploads_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["uploads"] == []
    assert body["total"] == 0
    assert body["by_status"] == [
        {"status": status, "count": 0} for status in _STATUSES
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_uploads_rows_agree_with_single_upload_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    ticket = _ticket(client, project["id"], filename="frame.png", declared_size=100)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["uploads"]) == 1
    row = body["uploads"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/uploads/{ticket.upload_id}/overview").json()
    assert row["upload_id"] == str(ticket.upload_id)
    assert row["filename"] == "frame.png"
    assert row["project_name"] == "Alpha"
    assert row["status"] == "pending"
    assert row["counts"]["project_tickets"] == 1
    for key in _ROW_KEYS:
        if key == "generated_at":
            continue
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_uploads_completed_row_derives_byte_accounting(client):
    _clear(client)
    project = _project(client, "Alpha")
    ticket = _ticket(
        client,
        project["id"],
        declared_size=100,
        size_bytes=40,
        status="complete",
    )

    row = _board(client, status="complete").json()["uploads"][0]
    assert row["status"] == "complete"
    assert row["size_bytes"] == 40
    assert row["bytes_remaining"] == 60
    assert row["progress"] == 0.4
    overview = client.get(f"{PREFIX}/uploads/{ticket.upload_id}/overview").json()
    for key in ("bytes_remaining", "progress", "expired", "counts"):
        assert row[key] == overview[key], key


def test_workspace_uploads_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    fixed_time = "2026-01-01T00:00:00+00:00"
    ids = [
        str(_ticket(client, project["id"], created_at=fixed_time).upload_id)
        for _ in range(4)
    ]

    rows = _board(client).json()["uploads"]
    assert [row["upload_id"] for row in rows] == [
        row["upload_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["created_at"], str(row["upload_id"])),
            reverse=True,
        )
    ]
    assert {row["upload_id"] for row in rows} == set(ids)


def test_workspace_uploads_status_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    pending = _ticket(client, project["id"], status="pending")
    complete = _ticket(
        client, project["id"], status="complete", size_bytes=100, declared_size=100
    )

    all_body = _board(client).json()
    assert all_body["total"] == 2
    counts = {bucket["status"]: bucket["count"] for bucket in all_body["by_status"]}
    assert counts == {"pending": 1, "complete": 1}

    filtered = _board(client, status="complete").json()
    assert filtered["total"] == 1
    assert [row["upload_id"] for row in filtered["uploads"]] == [str(complete.upload_id)]
    assert {
        bucket["status"]: bucket["count"] for bucket in filtered["by_status"]
    } == {"pending": 0, "complete": 1}
    assert pending.upload_id != complete.upload_id


def test_workspace_uploads_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_ticket = _ticket(client, alpha["id"])
    _ticket(client, beta["id"])

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["upload_id"] for row in body["uploads"]] == [str(alpha_ticket.upload_id)]
    assert body["uploads"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_status"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_uploads_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for _ in range(4):
        _ticket(client, project["id"])

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["uploads"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_status"]) == 4


def test_workspace_uploads_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"status": "unknown"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_uploads_breakdown_agrees_with_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    for status, size in (("pending", 0), ("complete", 100), ("complete", 50)):
        _ticket(client, project["id"], status=status, size_bytes=size, declared_size=100)

    board = _board(client).json()
    stats = client.get(f"{PREFIX}/uploads/stats").json()
    assert board["total"] == stats["total_tickets"]
    board_counts = {bucket["status"]: bucket["count"] for bucket in board["by_status"]}
    stats_counts = {bucket["status"]: bucket["count"] for bucket in stats["by_status"]}
    assert board_counts == stats_counts
