"""Authoritative workspace asset-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"assets", "total", "by_type", "by_status", "generated_at"}
_ROW_KEYS = {
    "asset_id",
    "asset_name",
    "asset_type",
    "status",
    "version",
    "project_id",
    "project_name",
    "created_at",
    "published",
    "counts",
}
_COUNT_KEYS = {"versions", "upstream", "downstream", "comments", "tags"}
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
_STATUSES = ["pending", "processing", "ready", "failed", "deleted"]


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/assets", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _asset(client, project_id, name, *, type="image", status="ready", tags=None):
    from app.schemas.asset import Asset
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    asset = Asset(
        id=uuid4(),
        project_id=UUID(project_id),
        type=type,
        name=name,
        storage={
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 16,
            "content_type": "image/png",
        },
        tags=tags or [],
        creator_id=uuid4(),
        status=status,
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.ASSETS, str(asset.id), asset.model_dump(mode="json")
    )
    return asset


def _receipt():
    return {
        "asset_id": str(uuid4()),
        "project_id": str(uuid4()),
        "version": 1,
        "version_folder": "Ver_001",
        "comment": "release",
        "thumbnail": None,
        "published_by": str(uuid4()),
        "published_at": "2026-01-01T00:00:00",
        "source_key": "asset.png",
        "published_path": "Publish/asset_v001.png",
        "checksum_sha256": "deadbeef",
        "size_bytes": 100,
    }


def _publish(client, asset_id):
    updated = client.patch(
        f"{PREFIX}/assets/{asset_id}",
        json={"metadata": {"publish_receipt": _receipt()}},
    )
    assert updated.status_code == 200, updated.text
    return updated.json()


def test_workspace_assets_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["assets"] == []
    assert body["total"] == 0
    assert body["by_type"] == [{"type": current, "count": 0} for current in _TYPES]
    assert body["by_status"] == [{"status": current, "count": 0} for current in _STATUSES]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_assets_rows_agree_with_single_asset_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "live", tags=["hero"])
    _asset(client, project["id"], "gone", status="deleted")  # excluded everywhere

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["assets"]) == 1
    row = body["assets"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/assets/{asset.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert row["counts"]["tags"] == 1
    assert row["published"] is False


def test_workspace_assets_newest_first_with_stable_tiebreak(client):
    _clear(client)
    project = _project(client, "Alpha")
    ids = [str(_asset(client, project["id"], f"A{i}").id) for i in range(4)]

    rows = _board(client).json()["assets"]
    # Ordering is by (created_at, id) descending, using the row's own values.
    assert [row["asset_id"] for row in rows] == [
        row["asset_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["created_at"], str(row["asset_id"])),
            reverse=True,
        )
    ]
    assert {row["asset_id"] for row in rows} == set(ids)


def test_workspace_assets_type_and_status_filters_scope_breakdowns(client):
    _clear(client)
    project = _project(client, "Alpha")
    _asset(client, project["id"], "img-ready", type="image", status="ready")
    _asset(client, project["id"], "vid-ready", type="video", status="ready")
    _asset(client, project["id"], "img-failed", type="image", status="failed")

    all_body = _board(client).json()
    assert all_body["total"] == 3
    assert {bucket["type"]: bucket["count"] for bucket in all_body["by_type"]}["image"] == 2
    assert {bucket["status"]: bucket["count"] for bucket in all_body["by_status"]}["ready"] == 2

    image = _board(client, type="image").json()
    assert image["total"] == 2
    assert {row["asset_type"] for row in image["assets"]} == {"image"}
    # Breakdowns describe the filtered scope, so the other type bucket is zero.
    assert {bucket["type"]: bucket["count"] for bucket in image["by_type"]}["video"] == 0
    assert sum(bucket["count"] for bucket in image["by_type"]) == 2

    failed = _board(client, status="failed").json()
    assert failed["total"] == 1
    assert {row["status"] for row in failed["assets"]} == {"failed"}
    assert sum(bucket["count"] for bucket in failed["by_status"]) == 1


def test_workspace_assets_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_asset = _asset(client, alpha["id"], "in-alpha")
    _asset(client, beta["id"], "in-beta")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [row["asset_id"] for row in body["assets"]] == [str(alpha_asset.id)]
    assert body["assets"][0]["project_name"] == "Alpha"
    assert sum(bucket["count"] for bucket in body["by_type"]) == 1

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_assets_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client, "Alpha")
    for index in range(4):
        _asset(client, project["id"], f"A{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["assets"]) == 2
    # Whole-scope counters are never bounded by the page.
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_type"]) == 4
    assert sum(bucket["count"] for bucket in body["by_status"]) == 4


def test_workspace_assets_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"type": "bogus"}, {"status": "paused"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_workspace_assets_unfiltered_breakdowns_agree_with_stats(client):
    _clear(client)
    project = _project(client, "Alpha")
    asset = _asset(client, project["id"], "published", type="lora")
    _publish(client, asset.id)

    board = _board(client).json()
    stats = client.get(f"{PREFIX}/assets/stats").json()
    assert board["total"] == stats["total"]
    assert board["by_type"] == stats["by_type"]
    assert board["by_status"] == stats["by_status"]
    # The published flag reuses the /publishes/stats receipt parser.
    assert board["assets"][0]["published"] is True
