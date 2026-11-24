"""Authoritative workspace publish-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"publishes", "total", "by_type", "generated_at"}
_ROW_KEYS = {
    "asset_id",
    "asset_name",
    "asset_type",
    "project_id",
    "project_name",
    "version",
    "size_bytes",
    "published_at",
    "counts",
}
_COUNT_KEYS = {"project_published", "project_bytes", "total_published"}
_TYPES = [
    "image",
    "video",
    "audio",
    "model3d",
    "splat",
    "texture",
    "dataset",
    "lora",
    "scene",
    "resource",
]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/publishes", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _asset(client, project_id, name, asset_type):
    created = client.post(
        f"{PREFIX}/assets/register",
        json={
            "project_id": project_id,
            "type": asset_type,
            "name": name,
            "storage": {"key": f"{name}.bin", "size_bytes": 16, "content_type": "application/octet-stream"},
        },
    )
    assert created.status_code == 201, created.text
    return created.json()


def _receipt(*, version=1, size_bytes=100, published_at="2026-01-01T00:00:00"):
    return {
        "version": version,
        "version_folder": f"Ver_{version:03d}",
        "size_bytes": size_bytes,
        "published_at": published_at,
        "checksum_sha256": "deadbeef",
    }


def _publish(client, asset_id, receipt=None):
    patched = client.patch(
        f"{PREFIX}/assets/{asset_id}",
        json={"metadata": {"publish_receipt": receipt if receipt is not None else _receipt()}},
    )
    assert patched.status_code == 200, patched.text
    return patched.json()


def test_workspace_publishes_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["publishes"] == []
    assert body["total"] == 0
    assert body["by_type"] == [{"type": kind, "count": 0} for kind in _TYPES]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_publishes_rows_agree_with_single_publish_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "Hero", "image")
    receipt = _receipt(version=2, size_bytes=250)
    _publish(client, asset["id"], receipt)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["publishes"]) == 1
    row = body["publishes"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/publishes/{asset['id']}/overview").json()
    assert row["asset_id"] == asset["id"]
    assert row["asset_name"] == "Hero"
    assert row["project_name"] == "Alpha"
    assert row["version"] == 2
    assert row["size_bytes"] == 250
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_publishes_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    ids = []
    for name, when in (
        ("A", "2026-01-01T00:00:00+00:00"),
        ("B", "2026-03-01T00:00:00+00:00"),
        ("C", "2026-02-01T00:00:00+00:00"),
    ):
        asset = _asset(client, project["id"], name, "image")
        _publish(client, asset["id"], _receipt(published_at=when))
        ids.append(asset["id"])

    rows = _board(client).json()["publishes"]
    assert [row["asset_id"] for row in rows] == [ids[1], ids[2], ids[0]]
    assert [row["asset_name"] for row in rows] == ["B", "C", "A"]

    # Equal timestamps break deterministically by descending asset id.
    _clear(client)
    project = _project(client, "Beta")
    tied = []
    for name in ("X", "Y", "Z"):
        asset = _asset(client, project["id"], name, "video")
        _publish(client, asset["id"], _receipt(published_at="2026-01-01T00:00:00+00:00"))
        tied.append(asset["id"])
    rows = _board(client).json()["publishes"]
    assert [row["asset_id"] for row in rows] == sorted(tied, reverse=True)


def test_workspace_publishes_type_filter_scopes_breakdown(client):
    _clear(client)
    project = _project(client, "Alpha")
    image = _asset(client, project["id"], "Hero", "image")
    video = _asset(client, project["id"], "Trailer", "video")
    _publish(client, image["id"])
    _publish(client, video["id"])

    all_body = _board(client).json()
    assert all_body["total"] == 2
    counts = {bucket["type"]: bucket["count"] for bucket in all_body["by_type"]}
    assert counts["image"] == 1 and counts["video"] == 1
    assert sum(bucket["count"] for bucket in all_body["by_type"]) == 2

    filtered = _board(client, type="video").json()
    assert filtered["total"] == 1
    assert [row["asset_id"] for row in filtered["publishes"]] == [video["id"]]
    fcounts = {bucket["type"]: bucket["count"] for bucket in filtered["by_type"]}
    assert fcounts["image"] == 0 and fcounts["video"] == 1
    assert sum(bucket["count"] for bucket in filtered["by_type"]) == 1


def test_workspace_publishes_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_asset = _asset(client, alpha["id"], "Hero", "image")
    _publish(client, alpha_asset["id"])
    beta_asset = _asset(client, beta["id"], "Villain", "image")
    _publish(client, beta_asset["id"])

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["asset_id"] for row in body["publishes"]] == [alpha_asset["id"]]
    assert body["publishes"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_type"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_publishes_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for index in range(4):
        asset = _asset(client, project["id"], f"Asset{index}", "image")
        _publish(client, asset["id"])

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["publishes"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_type"]) == 4


def test_workspace_publishes_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"type": "not-a-type"}, {"project_id": "not-a-uuid"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_publishes_total_agrees_with_publish_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    for name, kind in (("Hero", "image"), ("Trailer", "video"), ("Ambient", "audio")):
        asset = _asset(client, project["id"], name, kind)
        _publish(client, asset["id"], _receipt(size_bytes=100))

    board = _board(client).json()
    stats = client.get(f"{PREFIX}/publishes/stats").json()
    assert board["total"] == stats["total_published"]
    assert sum(bucket["count"] for bucket in board["by_type"]) == stats["total_published"]
