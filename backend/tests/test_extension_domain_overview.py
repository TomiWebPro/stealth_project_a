"""Authoritative extension-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import NAMESPACE_URL, uuid5

from app.schemas.common import utcnow
from app.schemas.provider import (
    Extension,
    ExtensionManifest,
    ExtensionPermission,
    ExtensionRequirements,
)
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "counts",
    "by_type",
    "by_status",
    "by_permission",
    "extensions",
    "generated_at",
}
_COUNT_KEYS = {
    "total_registered",
    "total_installed",
    "enabled",
    "signed",
    "verified",
    "total_permissions",
    "unique_permissions",
    "total_capabilities",
}
_EXTENSION_KEYS = {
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
}
_TYPES = [
    "capability",
    "ui",
    "provider",
    "runtime",
    "bundle",
]
_STATUSES = ["installed", "enabled", "disabled", "update_available"]


def _overview(client, **params):
    return client.get(f"{PREFIX}/extensions/overview", params=params)


def _clear(client):
    client.app.state.store.clear()


def _extension_id(manifest_id: str):
    return uuid5(NAMESPACE_URL, f"studio-extension:{manifest_id}")


def _seed(
    client,
    manifest_id: str,
    *,
    type="provider",
    status="installed",
    permissions=(),
    capabilities=(),
    installed_at=None,
    signed=False,
    verified=False,
):
    """Seed both the installed store and the registry so both views can agree."""
    manifest = ExtensionManifest(
        id=manifest_id,
        name=manifest_id,
        version="1.0.0",
        publisher="Test Publisher",
        type=type,
        requirements=ExtensionRequirements(
            app_versions=">=0.1.0",
            permissions=[ExtensionPermission(name=name) for name in permissions],
            capabilities=list(capabilities),
        ),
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
    client.app.state.store.put(
        Collections.EXTENSION_REGISTRY, manifest_id, manifest.model_dump(mode="json")
    )
    return extension_id


def test_extension_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_registered": 0,
        "total_installed": 0,
        "enabled": 0,
        "signed": 0,
        "verified": 0,
        "total_permissions": 0,
        "unique_permissions": 0,
        "total_capabilities": 0,
    }
    assert [row["type"] for row in body["by_type"]] == _TYPES
    assert all(row["count"] == 0 for row in body["by_type"])
    assert [row["status"] for row in body["by_status"]] == _STATUSES
    assert all(row["count"] == 0 for row in body["by_status"])
    assert body["by_permission"] == []
    assert body["extensions"] == []
    assert body["generated_at"]


def test_extension_domain_overview_agrees_with_stats_and_feed(client):
    # A fresh store seeds 3 registry manifests but no installed extensions.
    response = _overview(client, limit=3)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/extensions/stats").json()
    feed = client.get(f"{PREFIX}/extensions/feed", params={"limit": 50}).json()

    assert body["counts"] == {
        "total_registered": stats["total_registered"],
        "total_installed": stats["total_installed"],
        "enabled": stats["enabled"],
        "signed": stats["signed"],
        "verified": stats["verified"],
        "total_permissions": stats["total_permissions"],
        "unique_permissions": stats["unique_permissions"],
        "total_capabilities": stats["total_capabilities"],
    }
    assert body["by_type"] == stats["by_type"]
    assert body["by_status"] == stats["by_status"]
    assert body["by_permission"] == stats["by_permission"]
    assert body["counts"]["total_registered"] == 3
    assert body["counts"]["total_installed"] == 0
    assert body["extensions"] == feed["items"]
    assert body["counts"]["total_installed"] == feed["total"]


def test_extension_domain_overview_page_shape_and_agreement_with_items(client):
    _clear(client)
    older = _seed(
        client,
        "com.studio.older",
        type="ui",
        status="enabled",
        permissions=("assets.read",),
        capabilities=("cap.a",),
        signed=True,
    )
    newer = _seed(
        client,
        "com.studio.newer",
        type="provider",
        status="disabled",
        permissions=("provider.access",),
        verified=True,
    )

    body = _overview(client, limit=1).json()
    stats = client.get(f"{PREFIX}/extensions/stats").json()
    feed = client.get(f"{PREFIX}/extensions/feed", params={"limit": 1}).json()

    assert body["counts"]["total_registered"] == 2
    assert body["counts"]["total_installed"] == 2
    # Whole-scope counts agree with stats and are never bounded by the page.
    assert body["counts"] == {
        "total_registered": stats["total_registered"],
        "total_installed": stats["total_installed"],
        "enabled": stats["enabled"],
        "signed": stats["signed"],
        "verified": stats["verified"],
        "total_permissions": stats["total_permissions"],
        "unique_permissions": stats["unique_permissions"],
        "total_capabilities": stats["total_capabilities"],
    }
    # extensions is the bounded newest-first page from /extensions/feed.
    assert [row["extension_id"] for row in body["extensions"]] == [
        row["extension_id"] for row in feed["items"][:1]
    ]
    assert all(set(row) == _EXTENSION_KEYS for row in body["extensions"])
    assert body["extensions"][0]["extension_id"] == str(newer)
    assert older != newer


def test_extension_domain_overview_type_and_status_filters(client):
    _clear(client)
    _seed(client, "com.studio.ui", type="ui", status="enabled")
    _seed(client, "com.studio.provider", type="provider", status="disabled")

    ui = _overview(client, type="ui").json()
    stats = client.get(f"{PREFIX}/extensions/stats", params={"type": "ui"}).json()
    feed = client.get(f"{PREFIX}/extensions/feed", params={"type": "ui"}).json()
    assert ui["counts"] == {
        "total_registered": stats["total_registered"],
        "total_installed": stats["total_installed"],
        "enabled": stats["enabled"],
        "signed": stats["signed"],
        "verified": stats["verified"],
        "total_permissions": stats["total_permissions"],
        "unique_permissions": stats["unique_permissions"],
        "total_capabilities": stats["total_capabilities"],
    }
    assert ui["by_permission"] == stats["by_permission"]
    assert [row["extension_id"] for row in ui["extensions"]] == [
        row["extension_id"] for row in feed["items"]
    ]
    assert all(row["type"] == "ui" for row in ui["extensions"])

    enabled = _overview(client, status="enabled").json()
    assert enabled["counts"]["total_installed"] == 1
    assert all(row["status"] == "enabled" for row in enabled["extensions"])

    # A well-formed combination matching no slice is a valid zero-filled snapshot.
    none = _overview(client, type="bundle", status="update_available").json()
    assert none["counts"]["total_registered"] == 0
    assert none["counts"]["total_installed"] == 0
    assert none["extensions"] == []
    assert all(row["count"] == 0 for row in none["by_type"])
    assert all(row["count"] == 0 for row in none["by_status"])


def test_extension_domain_overview_limit_bounds_only_the_page(client):
    _clear(client)
    for i in range(4):
        _seed(client, f"com.studio.limit-{i}")

    stats = client.get(f"{PREFIX}/extensions/stats").json()
    body = _overview(client, limit=2).json()
    assert len(body["extensions"]) == 2
    # Totals and all breakdowns are never bounded by the page.
    assert body["counts"]["total_installed"] == stats["total_installed"] == 4
    assert sum(row["count"] for row in body["by_status"]) == stats["total_installed"]


def test_extension_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    first = _overview(client).json()
    assert first["counts"]["total_installed"] == 0
    assert first["extensions"] == []

    ext_id = _seed(client, "com.studio.live", status="enabled")
    second = _overview(client).json()
    assert second["counts"]["total_installed"] == 1
    assert second["counts"]["enabled"] == 1
    assert [row["extension_id"] for row in second["extensions"]] == [str(ext_id)]

    client.app.state.store.delete(Collections.EXTENSIONS, str(ext_id))
    after = _overview(client).json()
    assert after["counts"]["total_installed"] == 0
    assert after["extensions"] == []


def test_extension_domain_overview_literal_route_wins_over_extension_id(client):
    _clear(client)
    extension_id = _seed(client, "overview")

    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The templated detail route still resolves a regular extension id.
    detail = client.get(f"{PREFIX}/extensions/{extension_id}")
    assert detail.status_code == 200
    assert detail.json()["manifest"]["id"] == "overview"


def test_extension_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 201},
        {"type": "not-a-type"},
        {"status": "not-a-status"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
