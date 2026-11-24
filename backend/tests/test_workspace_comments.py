"""Authoritative workspace comment-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"comments", "total", "by_reference", "generated_at"}
_ROW_KEYS = {
    "comment_id",
    "project_id",
    "project_name",
    "asset_id",
    "author_id",
    "body",
    "created_at",
    "reference",
    "counts",
}
_COUNT_KEYS = {"project_comments", "project_authors", "project_assets", "thread_comments"}
_REFERENCES = ["asset", "project"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/comments", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _comment(client, project_id, *, body="A comment", asset_id=None, created_at=None):
    """Write a Comment straight to the authoritative store."""
    from app.schemas.common import utcnow
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    comment = Comment(
        id=uuid4(),
        project_id=UUID(project_id),
        asset_id=asset_id,
        author_id=uuid4(),
        body=body,
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.COMMENTS, str(comment.id), comment.model_dump(mode="json")
    )
    return comment


def test_workspace_comments_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["comments"] == []
    assert body["total"] == 0
    assert body["by_reference"] == [
        {"reference": reference, "count": 0} for reference in _REFERENCES
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_comments_rows_agree_with_single_comment_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    comment = _comment(client, project["id"], body="first note")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["comments"]) == 1
    row = body["comments"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/comments/{comment.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert row["project_name"] == "Alpha"
    assert row["reference"] == "project"
    assert row["counts"]["project_comments"] == 1


def test_workspace_comments_asset_reference_row_agrees_with_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset_id = uuid4()
    comment = _comment(client, project["id"], asset_id=asset_id, body="on an asset")

    row = _board(client).json()["comments"][0]
    overview = client.get(f"{PREFIX}/comments/{comment.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert row["reference"] == "asset"
    assert row["asset_id"] == str(asset_id)


def test_workspace_comments_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    fixed_time = "2026-01-01T00:00:00+00:00"
    ids = [
        str(
            _comment(
                client, project["id"], created_at=fixed_time, body=f"note {index}"
            ).id
        )
        for index in range(4)
    ]

    rows = _board(client).json()["comments"]
    assert [row["comment_id"] for row in rows] == [
        row["comment_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["created_at"], str(row["comment_id"])),
            reverse=True,
        )
    ]
    assert {row["comment_id"] for row in rows} == set(ids)


def test_workspace_comments_reference_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset_comment = _comment(client, project["id"], asset_id=uuid4(), body="asset")
    project_comment = _comment(client, project["id"], body="project")

    all_body = _board(client).json()
    assert all_body["total"] == 2
    counts = {bucket["reference"]: bucket["count"] for bucket in all_body["by_reference"]}
    assert counts == {"asset": 1, "project": 1}

    filtered = _board(client, reference="asset").json()
    assert filtered["total"] == 1
    assert [row["comment_id"] for row in filtered["comments"]] == [
        str(asset_comment.id)
    ]
    assert {
        bucket["reference"]: bucket["count"] for bucket in filtered["by_reference"]
    } == {"asset": 1, "project": 0}
    assert project_comment.id != asset_comment.id


def test_workspace_comments_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_comment = _comment(client, alpha["id"], body="alpha note")
    _comment(client, beta["id"], body="beta note")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["comment_id"] for row in body["comments"]] == [str(alpha_comment.id)]
    assert body["comments"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_reference"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_comments_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for index in range(4):
        _comment(client, project["id"], body=f"note {index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["comments"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_reference"]) == 4


def test_workspace_comments_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"reference": "unknown"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_comments_breakdown_agrees_with_feed_references(client):
    _clear(client)
    project = _project(client, "Alpha")
    for asset_id in (uuid4(), None, uuid4()):
        _comment(client, project["id"], asset_id=asset_id, body="note")

    board = _board(client).json()
    feed = client.get(f"{PREFIX}/comments/feed").json()
    assert board["total"] == feed["total"]
    board_refs = sorted(
        (row["comment_id"], "asset" if row["asset_id"] else "project")
        for row in board["comments"]
    )
    feed_refs = sorted(
        (item["comment_id"], "asset" if item["asset_id"] else "project")
        for item in feed["items"]
    )
    assert board_refs == feed_refs
