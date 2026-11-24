"""Authoritative workspace extension-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import NAMESPACE_URL, uuid5

from app.schemas.common import utcnow
from app.schemas.provider import Extension, ExtensionManifest, ExtensionRequirements
from app.storage.base import Collections

from .conftest import PREFIX

_TYPES = ("capability", "ui", "provider", "runtime", "bundle")
_STATUSES = ("installed", "enabled", "disabled", "update_available")
_KEYS = {"extensions", "total", "by_status", "by_type", "generated_at"}
_ROW_KEYS = {
    "extension_id",
    "manifest_id",
    "name",
    "version",
    "publisher",
    "type",
    "status",
    "signed",
    "verified",
    "installed_at",
    "counts",
}
_COUNT_KEYS = {"permissions", "capabilities", "provider_ids", "ui_contributions", "dependencies"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/extensions", params=params)


def _clear(client):
    client.app.state.store.clear()


def _extension_id(manifest_id: str):
    return uuid5(NAMESPACE_URL, f"studio-extension:{manifest_id}")


def _seed_extension(
    client,
    manifest_id: str,
    *,
    name="Extension",
    type="provider",
    status="installed",
    publisher="Studio Platform",
    version="1.0.0",
    installed_at=None,
    signed=False,
    verified=False,
    permissions=None,
    capabilities=None,
):
    requirements = ExtensionRequirements(
        app_versions=">=0.2.0",
        permissions=permissions or [],
        capabilities=capabilities or [],
    )
    manifest = ExtensionManifest(
        id=manifest_id,
        name=name,
        version=version,
        publisher=publisher,
        type=type,
        requirements=requirements,
    )
    extension = Extension(
        manifest=manifest,
        status=status,
        installed_at=installed_at or utcnow(),
        signed=signed,
        verified=verified,
    )
    extension_id = _extension_id(manifest_id)
    client.app.state.store.put(
        Collections.EXTENSIONS, str(extension_id), extension.model_dump(mode="json")
    )
    return extension_id


def test_workspace_extensions_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["extensions"] == []
    assert body["total"] == 0
    assert [bucket["status"] for bucket in body["by_status"]] == list(_STATUSES)
    assert all(bucket["count"] == 0 for bucket in body["by_status"])
    assert [bucket["type"] for bucket in body["by_type"]] == list(_TYPES)
    assert all(bucket["count"] == 0 for bucket in body["by_type"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_extensions_rows_agree_with_single_extension_overview(client):
    _clear(client)
    extension_id = _seed_extension(
        client,
        "com.studio.board",
        name="Board",
        type="capability",
        status="enabled",
        signed=True,
        verified=True,
        capabilities=["generate-image"],
    )

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["extensions"]) == 1
    row = body["extensions"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    assert row["counts"]["capabilities"] == 1
    overview = client.get(f"{PREFIX}/extensions/{extension_id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_extensions_newest_first_with_unique_rows(client):
    _clear(client)
    now = utcnow()
    for index in range(3):
        _seed_extension(
            client, f"com.studio.board.{index}", installed_at=now - timedelta(hours=index)
        )

    body = _board(client).json()
    timestamps = [row["installed_at"] for row in body["extensions"]]
    assert timestamps == sorted(timestamps, reverse=True)
    assert len({row["extension_id"] for row in body["extensions"]}) == body["total"] == 3


def test_workspace_extensions_by_status_agrees_with_stats(client):
    _clear(client)
    _seed_extension(client, "com.studio.a", status="installed")
    _seed_extension(client, "com.studio.b", status="enabled")
    _seed_extension(client, "com.studio.c", status="enabled")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/extensions/stats").json()
    assert body["total"] == stats["total_installed"] == 3
    assert body["by_status"] == stats["by_status"]
    assert sum(bucket["count"] for bucket in body["by_status"]) == body["total"]


def test_workspace_extensions_by_type_counts_installed_extensions(client):
    _clear(client)
    _seed_extension(client, "com.studio.provider", type="provider")
    _seed_extension(client, "com.studio.ui", type="ui")
    _seed_extension(client, "com.studio.ui2", type="ui")

    body = _board(client).json()
    assert {bucket["type"]: bucket["count"] for bucket in body["by_type"]} == {
        "capability": 0,
        "ui": 2,
        "provider": 1,
        "runtime": 0,
        "bundle": 0,
    }
    assert sum(bucket["count"] for bucket in body["by_type"]) == body["total"]


def test_workspace_extensions_type_filter_narrows_scope(client):
    _clear(client)
    _seed_extension(client, "com.studio.provider", type="provider")
    _seed_extension(client, "com.studio.ui", type="ui")

    matching = _board(client, type="ui")
    assert matching.status_code == 200, matching.text
    body = matching.json()
    assert body["total"] == 1
    assert body["extensions"][0]["type"] == "ui"
    assert sum(bucket["count"] for bucket in body["by_type"]) == 1

    empty = _board(client, type="bundle")
    assert empty.status_code == 200, empty.text
    body = empty.json()
    assert body["total"] == 0
    assert body["extensions"] == []


def test_workspace_extensions_status_filter_narrows_scope(client):
    _clear(client)
    _seed_extension(client, "com.studio.installed", status="installed")
    _seed_extension(client, "com.studio.enabled", status="enabled")

    matching = _board(client, status="enabled")
    assert matching.status_code == 200, matching.text
    body = matching.json()
    assert body["total"] == 1
    assert body["extensions"][0]["status"] == "enabled"
    assert sum(bucket["count"] for bucket in body["by_status"]) == 1

    empty = _board(client, status="update_available")
    assert empty.status_code == 200, empty.text
    assert empty.json()["total"] == 0


def test_workspace_extensions_limit_bounds_page_only(client):
    _clear(client)
    for index in range(3):
        _seed_extension(client, f"com.studio.limit.{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["extensions"]) == 2
    assert body["total"] == 3
    assert sum(bucket["count"] for bucket in body["by_status"]) == 3


def test_workspace_extensions_skips_extension_without_install_time(client):
    _clear(client)
    _seed_extension(client, "com.studio.no-time")
    manifest = ExtensionManifest(
        id="com.studio.no-time",
        name="No time",
        version="1.0.0",
        publisher="Studio Platform",
        type="provider",
        requirements=ExtensionRequirements(app_versions=">=0.2.0"),
    )
    document = Extension(manifest=manifest, status="installed").model_dump(mode="json")
    client.app.state.store.put(Collections.EXTENSIONS, str(_extension_id(manifest.id)), document)

    assert _board(client).json()["total"] == 0


def test_workspace_extensions_is_derived_live_from_the_store(client):
    _clear(client)
    assert _board(client).json()["total"] == 0

    extension_id = _seed_extension(client, "com.studio.live")
    body = _board(client).json()
    assert body["total"] == 1
    assert body["extensions"][0]["extension_id"] == str(extension_id)

    client.app.state.store.delete(Collections.EXTENSIONS, str(extension_id))
    assert _board(client).json()["total"] == 0


def test_workspace_extensions_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"type": "not-a-type"},
        {"status": "not-a-status"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
