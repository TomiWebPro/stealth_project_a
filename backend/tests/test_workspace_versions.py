"""Authoritative workspace version-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"versions", "total", "by_version", "generated_at"}
_ROW_KEYS = {
    "asset_id",
    "project_id",
    "project_name",
    "asset_name",
    "asset_type",
    "version",
    "created_by",
    "created_at",
    "is_latest",
    "counts",
}
_COUNT_KEYS = {"asset_versions", "revisions"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/versions", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _storage():
    return {"key": "asset.png", "size_bytes": 16, "content_type": "image/png"}


def _asset(client, project_id, name):
    created = client.post(
        f"{PREFIX}/assets/register",
        json={
            "project_id": project_id,
            "type": "image",
            "name": name,
            "storage": _storage(),
        },
    )
    assert created.status_code == 201, created.text
    return created.json()


def _version(client, asset_id):
    created = client.post(
        f"{PREFIX}/assets/{asset_id}/versions",
        json={"storage": _storage()},
    )
    assert created.status_code == 201, created.text
    return created.json()


def test_workspace_versions_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["versions"] == []
    assert body["total"] == 0
    assert body["by_version"] == []
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_versions_rows_agree_with_single_version_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "Avatars")
    _version(client, asset["id"])  # v2

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 2
    assert len(body["versions"]) == 2

    by_key = {(row["asset_id"], row["version"]): row for row in body["versions"]}
    assert set(by_key) == {(asset["id"], 1), (asset["id"], 2)}
    for version in (1, 2):
        row = by_key[(asset["id"], version)]
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        overview = client.get(
            f"{PREFIX}/assets/{asset['id']}/versions/{version}/overview"
        ).json()
        for key in _ROW_KEYS:
            assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_versions_newest_first_with_stable_tiebreak(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    a = _asset(client, alpha["id"], "Avatars")
    _version(client, a["id"])
    b = _asset(client, alpha["id"], "Backdrops")

    rows = _board(client).json()["versions"]
    assert [(row["asset_id"], row["version"]) for row in rows] == [
        (b["id"], 1),
        (a["id"], 2),
        (a["id"], 1),
    ]


def test_workspace_versions_by_version_agrees_with_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    a = _asset(client, project["id"], "Avatars")
    _version(client, a["id"])
    _version(client, a["id"])
    b = _asset(client, project["id"], "Backdrops")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/versions/stats").json()
    assert body["total"] == stats["total_versions"] == 4
    assert body["by_version"] == [
        {"version": 1, "count": 2},
        {"version": 2, "count": 1},
        {"version": 3, "count": 1},
    ]
    assert body["by_version"] == [
        {"version": bucket["version"], "count": bucket["count"]}
        for bucket in stats["by_version"]
    ]
    assert sum(bucket["count"] for bucket in body["by_version"]) == body["total"]


def test_workspace_versions_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    a = _asset(client, alpha["id"], "Avatars")
    b = _asset(client, beta["id"], "Backdrops")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [(row["asset_id"], row["project_name"]) for row in body["versions"]] == [
        (a["id"], "Alpha")
    ]

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_versions_excludes_soft_deleted_assets(client):
    _clear(client)
    project = _project(client, "Alpha")
    a = _asset(client, project["id"], "Avatars")
    b = _asset(client, project["id"], "Backdrops")
    deleted = client.delete(f"{PREFIX}/assets/{b['id']}")
    assert deleted.status_code in (200, 204), deleted.text

    body = _board(client, project_id=project["id"]).json()
    assert body["total"] == 1
    assert [row["asset_id"] for row in body["versions"]] == [a["id"]]


def test_workspace_versions_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "Avatars")
    for _ in range(3):
        _version(client, asset["id"])

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["versions"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_version"]) == 4


def test_workspace_versions_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"project_id": "not-a-uuid"}, {"limit": "many"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
