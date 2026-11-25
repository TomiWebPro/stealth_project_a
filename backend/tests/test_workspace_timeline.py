"""Authoritative workspace timeline-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_KINDS = ("project", "asset", "job", "conversation", "message", "comment", "upload")
_KEYS = {"entries", "total", "by_kind", "generated_at"}
_ROW_KEYS = {
    "kind",
    "entry_id",
    "project_id",
    "project_name",
    "occurred_at",
    "label",
    "detail",
    "tone",
    "counts",
}
_COUNT_KEYS = {"project_entries", "project_kinds", "workspace_entries", "by_kind"}
_KIND_COUNT_KEYS = {"kind", "count"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/timeline", params=params)


def _timeline(client, **params):
    return client.get(f"{PREFIX}/timeline", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/timeline/stats", params=params)


def _overview(client, kind, entry_id):
    return client.get(f"{PREFIX}/timeline/{kind}:{entry_id}/overview")


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Timeline Board Project", now=None):
    from app.schemas.auth import Project
    from app.storage.base import Collections

    now = now or utcnow()
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        description="A seeded project",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.PROJECTS, project.id, project)
    return project


def _asset(client, project_id, *, now=None, status="ready"):
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Character sheet",
        status=status,
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset)
    return asset


def _job(client, project_id, *, now=None, status="succeeded"):
    from app.schemas.operation import Job
    from app.storage.base import Collections

    now = now or utcnow()
    job = Job(
        id=uuid4(),
        project_id=project_id,
        operation_id="text-to-image",
        schema_version="1.0.0",
        status=status,
        created_by=uuid4(),
        created_at=now,
    )
    _put(client, Collections.JOBS, job.id, job)
    return job


def _comment(client, project_id, *, now=None, body="Looks good"):
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    now = now or utcnow()
    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        author_id=uuid4(),
        body=body,
        created_at=now,
    )
    _put(client, Collections.COMMENTS, comment.id, comment)
    return comment


def _row(body, kind, entry_id):
    return next(
        row
        for row in body["entries"]
        if row["kind"] == kind and row["entry_id"] == str(entry_id)
    )


def test_workspace_timeline_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["entries"] == []
    assert body["total"] == 0
    assert [(bucket["kind"], bucket["count"]) for bucket in body["by_kind"]] == [
        (kind, 0) for kind in _KINDS
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_timeline_shape_total_and_breakdowns_agree(client):
    _clear(client)
    p1 = _project(client, "P1")
    p2 = _project(client, "P2")
    _asset(client, p1.id)
    _job(client, p2.id)
    _comment(client, p1.id)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    feed = _timeline(client, limit=100).json()
    stats = _stats(client).json()

    assert set(body) == _KEYS
    assert body["total"] == feed["total"] == stats["total_entries"] == 5
    assert len(body["entries"]) == min(body["total"], 50)
    for row in body["entries"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        for bucket in row["counts"]["by_kind"]:
            assert set(bucket) == _KIND_COUNT_KEYS
    for bucket in body["by_kind"]:
        assert set(bucket) == _KIND_COUNT_KEYS
    assert body["by_kind"] == stats["by_kind"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_timeline_rows_agree_with_single_entry_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    comment = _comment(client, project.id, body="Hello board")
    asset = _asset(client, project.id)

    body = _board(client, kind="comment").json()
    row = _row(body, "comment", comment.id)
    overview = _overview(client, "comment", comment.id).json()
    assert overview["detail"] == "Hello board"
    for key in (
        "entry_id",
        "kind",
        "project_id",
        "project_name",
        "occurred_at",
        "label",
        "detail",
        "tone",
        "counts",
    ):
        assert row[key] == overview[key], key

    body = _board(client, kind="asset").json()
    row = _row(body, "asset", asset.id)
    overview = _overview(client, "asset", asset.id).json()
    assert row["counts"] == overview["counts"]


def test_workspace_timeline_deterministic_newest_first_with_unique_rows(client):
    _clear(client)
    project = _project(client)
    base = utcnow()
    assets = [
        _asset(client, project.id, now=base + timedelta(seconds=2 * i))
        for i in range(3)
    ]
    comments = [
        _comment(client, project.id, now=base + timedelta(seconds=2 * i + 1))
        for i in range(3)
    ]

    body = _board(client).json()
    order = [
        (row["occurred_at"], row["kind"], row["entry_id"]) for row in body["entries"]
    ]
    assert order == sorted(order, reverse=True)
    ids = [(row["kind"], row["entry_id"]) for row in body["entries"]]
    assert len(ids) == len(set(ids)) == body["total"] == 7
    assert all(row["project_name"] == project.name for row in body["entries"])
    assert {str(asset.id) for asset in assets} <= {
        entry_id for kind, entry_id in ids if kind == "asset"
    }
    assert {str(comment.id) for comment in comments} <= {
        entry_id for kind, entry_id in ids if kind == "comment"
    }


def test_workspace_timeline_project_scope_narrows_rows_total_and_breakdowns(client):
    _clear(client)
    p1 = _project(client, "Alpha")
    p2 = _project(client, "Beta")
    _asset(client, p1.id)
    _job(client, p2.id)
    _comment(client, p2.id)

    full = _board(client).json()
    scoped = _board(client, project_id=str(p2.id)).json()
    feed = _timeline(client, project_id=str(p2.id), limit=100).json()
    stats = _stats(client, project_id=str(p2.id)).json()

    assert full["total"] == 5
    assert scoped["total"] == feed["total"] == 3
    assert {(row["kind"], row["entry_id"]) for row in scoped["entries"]} == {
        (item["kind"], item["id"]) for item in feed["items"]
    }
    assert all(row["project_id"] == str(p2.id) for row in scoped["entries"])
    assert scoped["by_kind"] == stats["by_kind"]
    assert [bucket["count"] for bucket in scoped["by_kind"] if bucket["kind"] == "job"] == [1]
    assert [bucket["count"] for bucket in scoped["by_kind"] if bucket["kind"] == "comment"] == [1]


def test_workspace_timeline_kind_narrows_rows_and_total_only(client):
    _clear(client)
    project = _project(client)
    _asset(client, project.id)
    _job(client, project.id)
    _comment(client, project.id)

    full = _board(client).json()
    assets = _board(client, kind="asset").json()
    stats = _stats(client, project_id=str(project.id)).json()

    assert full["total"] == 4
    assert assets["total"] == 1
    assert all(row["kind"] == "asset" for row in assets["entries"])
    assert [row["entry_id"] for row in assets["entries"]] == [
        row["entry_id"] for row in full["entries"] if row["kind"] == "asset"
    ]
    # by_kind still describes the whole project scope, not just the kind filter.
    assert assets["by_kind"] == full["by_kind"] == stats["by_kind"]


def test_workspace_timeline_unknown_project_uses_shared_404(client):
    _clear(client)
    project = _project(client)
    _comment(client, project.id)

    response = _board(client, project_id=str(uuid4()))
    assert response.status_code == 404, response.text
    assert set(response.json()) == {"error"}
    error = response.json()["error"]
    assert error["code"]
    assert error["message"]
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_workspace_timeline_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client)
    for i in range(3):
        _comment(client, project.id, body=f"C{i}")

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["entries"]) == 2
    assert page["entries"] == full["entries"][:2]
    assert page["by_kind"] == full["by_kind"]


def test_workspace_timeline_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)

    body = _board(client).json()
    assert body["total"] == 1  # the project itself is a timeline entry

    comment = _comment(client, project.id, body="Fresh")
    body = _board(client).json()
    assert body["total"] == 2
    assert _row(body, "comment", comment.id)["detail"] == "Fresh"

    asset = _asset(client, project.id)
    body = _board(client, kind="asset").json()
    assert body["total"] == 1
    assert _row(body, "asset", asset.id)["label"] == "Character sheet"

    client.app.state.store.delete("comments", str(comment.id))
    body = _board(client).json()
    assert body["total"] == 2  # project + asset
    assert all(row["kind"] != "comment" for row in body["entries"])


def test_workspace_timeline_invalid_inputs_use_shared_422(client):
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
