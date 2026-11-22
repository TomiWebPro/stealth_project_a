"""Authoritative comment-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX
from .test_comment_stats import _clear, _project, _seed_comment


def _comment(client, project_id, author_id, *, body="A comment", created_at=None, asset_id=None):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        asset_id=asset_id,
        author_id=author_id,
        body=body,
        created_at=created_at or utcnow(),
    )
    client.app.state.store.put(
        Collections.COMMENTS, str(comment.id), comment.model_dump(mode="json")
    )
    return comment

_REFERENCES = ["asset", "project"]
_KEYS = {
    "counts",
    "by_reference",
    "by_project",
    "by_author",
    "recent_comments",
    "newest_comment_at",
    "generated_at",
}
_COUNT_KEYS = {"total_comments", "total_authors", "total_projects"}
_ITEM_KEYS = {
    "comment_id",
    "project_id",
    "project_name",
    "asset_id",
    "author_id",
    "body",
    "created_at",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/comments/overview", params=params)


def test_comment_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {"total_comments": 0, "total_authors": 0, "total_projects": 0}
    assert body["by_reference"] == [{"reference": r, "count": 0} for r in _REFERENCES]
    assert body["by_project"] == []
    assert body["by_author"] == []
    assert body["recent_comments"] == []
    assert body["newest_comment_at"] is None
    assert body["generated_at"]


def test_comment_domain_overview_agrees_with_stats_and_feed(client):
    from app.schemas.common import utcnow

    _clear(client)
    now = utcnow()
    p1 = _project(client, "One")["id"]
    p2 = _project(client, "Two")["id"]
    asset_id = uuid4()
    u1, u2 = uuid4(), uuid4()

    _seed_comment(client, p1, u1, asset_id=asset_id, created_at=now - timedelta(hours=3))
    _seed_comment(client, p1, u2, created_at=now - timedelta(hours=2))
    newest = _seed_comment(client, p2, u1, asset_id=asset_id, created_at=now - timedelta(hours=1))

    response = _overview(client, recent_limit=1)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/comments/stats").json()
    feed = client.get(f"{PREFIX}/comments/feed").json()

    # Whole-scope counts, breakdowns and recency agree with /comments/stats.
    assert body["counts"] == {
        "total_comments": stats["total_comments"],
        "total_authors": stats["total_authors"],
        "total_projects": stats["total_projects"],
    }
    assert body["counts"] == {"total_comments": 3, "total_authors": 2, "total_projects": 2}
    assert body["by_reference"] == stats["by_reference"]
    assert body["by_project"] == stats["by_project"]
    assert body["by_author"] == stats["by_author"]
    assert body["newest_comment_at"] == stats["newest_comment_at"]

    # recent_comments is the bounded newest-first page from /comments/feed.
    assert [item["comment_id"] for item in body["recent_comments"]] == [
        item["comment_id"] for item in feed["items"][:1]
    ]
    assert body["recent_comments"][0]["comment_id"] == str(newest.id)
    assert set(body["recent_comments"][0]) == _ITEM_KEYS


def test_comment_domain_overview_project_scope_and_unknown_project_404(client):
    _clear(client)
    p1 = _project(client, "Scoped")["id"]
    p2 = _project(client, "Other")["id"]
    _seed_comment(client, p1, uuid4())
    _seed_comment(client, p1, uuid4())
    _seed_comment(client, p2, uuid4())

    scoped = _overview(client, project_id=p1)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"] == {"total_comments": 2, "total_authors": 2, "total_projects": 1}
    assert all(item["project_id"] == p1 for item in body["recent_comments"])

    # The scoped snapshot agrees with the scoped stats.
    stats = client.get(f"{PREFIX}/comments/stats", params={"project_id": p1}).json()
    assert body["counts"] == {
        "total_comments": stats["total_comments"],
        "total_authors": stats["total_authors"],
        "total_projects": stats["total_projects"],
    }
    assert body["by_reference"] == stats["by_reference"]
    assert body["by_project"] == stats["by_project"]
    assert body["by_author"] == stats["by_author"]
    assert body["newest_comment_at"] == stats["newest_comment_at"]

    # Unknown project uses the shared 404 envelope through both derivations.
    missing = _overview(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]


def test_comment_domain_overview_recent_limit_bounds_only_recent_page(client):
    _clear(client)
    project = _project(client, "Page")["id"]
    for idx in range(3):
        _comment(client, project, uuid4(), body=f"Comment {idx}")

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_comments"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_comments"] == 3
    assert body["counts"]["total_authors"] == 3
    assert body["counts"]["total_projects"] == 1
    assert {entry["reference"]: entry["count"] for entry in body["by_reference"]} == {
        "asset": 0,
        "project": 3,
    }
    assert sum(entry["comments"] for entry in body["by_project"]) == 3


def test_comment_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_comments"] == 0

    project = _project(client, "Live")["id"]
    seeded = _comment(client, project, uuid4(), body="Live comment")

    second = _overview(client).json()
    assert second["counts"] == {"total_comments": 1, "total_authors": 1, "total_projects": 1}
    assert len(second["recent_comments"]) == 1
    assert second["recent_comments"][0]["comment_id"] == str(seeded.id)
    assert second["recent_comments"][0]["body"] == "Live comment"

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_comments"] == 0
    assert after["recent_comments"] == []
    assert after["newest_comment_at"] is None


def test_comment_domain_overview_validation_errors(client):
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
