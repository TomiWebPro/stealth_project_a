"""Authoritative workspace tag-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"tags", "total", "by_project", "generated_at"}
_ROW_KEYS = {"tag", "asset_count", "project_count", "newest_asset_at", "counts"}
_COUNT_KEYS = {"tagged_assets", "tagged_projects", "scope_assets"}
_PROJECT_KEYS = {"project_id", "tags", "tagged_assets", "assignments"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/tags", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/tags/feed", params=params).json()


def _stats(client, **params):
    return client.get(f"{PREFIX}/tags/stats", params=params).json()


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Board Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name, **extra):
    payload = {
        "project_id": project_id,
        "type": "image",
        "name": name,
        "storage": {
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 0,
            "content_type": "image/png",
        },
        **extra,
    }
    response = client.post(f"{PREFIX}/assets/register", json=payload)
    assert response.status_code == 201
    return response.json()


def _row(body, tag):
    return next(row for row in body["tags"] if row["tag"] == tag)


def test_workspace_tags_shape_and_zero_filled_on_empty_store(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["tags"] == []
    assert body["total"] == 0
    assert body["by_project"] == []
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_tags_rows_agree_with_single_tag_overview(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _asset(client, p1, "A", tags=["hero", "approved", "hero"])
    _asset(client, p1, "B", tags=["hero", "concept"])
    _asset(client, p2, "D", tags=["hero"])

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 3  # hero, approved, concept
    feed = _feed(client)
    assert [row["tag"] for row in body["tags"]] == [item["tag"] for item in feed["items"]]

    for row in body["tags"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        overview = client.get(f"{PREFIX}/tags/{row['tag']}/overview").json()
        assert row["counts"] == overview["counts"]
        item = next(item for item in feed["items"] if item["tag"] == row["tag"])
        assert row["asset_count"] == item["asset_count"]
        assert row["project_count"] == item["project_count"]
        assert row["newest_asset_at"] == item["newest_asset_at"]

    hero = _row(body, "hero")
    assert hero["asset_count"] == 3
    assert hero["project_count"] == 2
    assert hero["counts"]["tagged_projects"] == 2
    assert hero["counts"]["scope_assets"] == 3
    assert response.headers["X-Request-ID"]


def test_workspace_tags_deterministic_newest_first_order(client):
    _clear(client)
    p = _project(client)["id"]
    _asset(client, p, "old", tags=["old-tag"])
    _asset(client, p, "new", tags=["new-tag"])

    body = _board(client).json()
    assert [row["tag"] for row in body["tags"]] == ["new-tag", "old-tag"]
    assert [row["tag"] for row in body["tags"]] == [
        item["tag"] for item in _feed(client)["items"]
    ]


def test_workspace_tags_by_project_agrees_with_stats(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _asset(client, p1, "A", tags=["hero", "approved"])
    _asset(client, p2, "B", tags=["hero"])

    body = _board(client).json()
    assert body["by_project"] == _stats(client)["by_project"]
    assert all(set(row) == _PROJECT_KEYS for row in body["by_project"])
    assert sum(row["assignments"] for row in body["by_project"]) == _stats(client)[
        "total_assignments"
    ]
    assert body["total"] == _stats(client)["total_tags"]


def test_workspace_tags_project_filter_narrows_breakdown_only(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _asset(client, p1, "A", tags=["hero"])
    _asset(client, p2, "B", tags=["villain"])
    full = _board(client).json()

    response = _board(client, project_id=p1)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["by_project"] == _stats(client, project_id=p1)["by_project"]
    assert [row["project_id"] for row in body["by_project"]] == [p1]
    # The scope narrows only the breakdown: rows and total stay canonical.
    assert body["tags"] == full["tags"]
    assert body["total"] == full["total"]
    assert response.headers["X-Request-ID"]


def test_workspace_tags_unknown_project_uses_shared_404(client):
    _clear(client)
    response = _board(client, project_id=uuid4())
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_workspace_tags_total_agrees_with_feed_and_stats(client):
    _clear(client)
    p = _project(client)["id"]
    _asset(client, p, "A", tags=["a", "b"])
    _asset(client, p, "B", tags=["b"])

    body = _board(client).json()
    assert body["total"] == _feed(client)["total"] == _stats(client)["total_tags"] == 2
    scoped = _board(client, project_id=p).json()
    assert scoped["total"] == body["total"]


def test_workspace_tags_limit_bounds_page_only(client):
    _clear(client)
    p = _project(client)["id"]
    for index in range(4):
        _asset(client, p, f"asset-{index}", tags=[f"tag-{index}"])

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["tags"]) == 2
    assert page["tags"] == full["tags"][:2]
    assert page["by_project"] == full["by_project"]


def test_workspace_tags_is_derived_live_from_the_store(client):
    _clear(client)
    p = _project(client)["id"]
    assert _board(client).json()["total"] == 0

    asset = _asset(client, p, "live", tags=["live-tag"])
    assert _row(_board(client).json(), "live-tag")["asset_count"] == 1

    assert client.delete(f"{PREFIX}/assets/{asset['id']}").status_code == 204
    assert _board(client).json()["tags"] == []


def test_workspace_tags_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"project_id": "not-a-uuid"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
