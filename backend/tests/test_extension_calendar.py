"""Authoritative extension-installation calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import NAMESPACE_URL, uuid5

from app.schemas.common import utcnow
from app.schemas.provider import Extension, ExtensionManifest, ExtensionRequirements
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_extensions",
    "by_type",
    "newest_extension_at",
    "generated_at",
}
_TYPES = ["capability", "ui", "provider", "runtime", "bundle"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/extensions/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_extension(
    client,
    manifest_id,
    *,
    type="provider",
    status="installed",
    installed_at=None,
):
    manifest = ExtensionManifest(
        id=manifest_id,
        name=manifest_id,
        version="1.0.0",
        publisher="Studio Platform",
        type=type,
        requirements=ExtensionRequirements(app_versions=">=0.2.0"),
    )
    extension = Extension(
        manifest=manifest,
        status=status,
        installed_at=installed_at or utcnow(),
        signed=False,
        verified=False,
    )
    extension_id = uuid5(NAMESPACE_URL, f"studio-extension:{manifest_id}")
    client.app.state.store.put(
        Collections.EXTENSIONS, str(extension_id), extension.model_dump(mode="json")
    )
    return extension_id


def _type_counts(entries):
    return [(entry["type"], entry["count"]) for entry in entries]


def test_extension_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_extensions"] == 0
    assert _type_counts(body["by_type"]) == [(type_, 0) for type_ in _TYPES]
    assert body["newest_extension_at"] is None
    assert body["generated_at"]


def test_extension_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    # Day 1: two installations of different types.
    _seed_extension(client, "com.studio.one", type="provider", installed_at=_DAY_1)
    _seed_extension(client, "com.studio.two", type="capability", installed_at=_DAY_1)
    # Day 2: one installation.
    _seed_extension(client, "com.studio.three", type="ui", installed_at=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_type"}
    assert _type_counts(body["days"][0]["by_type"]) == [
        ("capability", 1),
        ("ui", 0),
        ("provider", 1),
        ("runtime", 0),
        ("bundle", 0),
    ]
    assert body["total"] == 2
    assert body["total_extensions"] == 3
    assert _type_counts(body["by_type"]) == [
        ("capability", 1),
        ("ui", 1),
        ("provider", 1),
        ("runtime", 0),
        ("bundle", 0),
    ]
    assert body["newest_extension_at"].startswith("2026-11-20T12:00:00")

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/extensions/feed").json()
    assert body["total_extensions"] == feed["total"]
    assert body["newest_extension_at"] == feed["items"][0]["installed_at"]


def test_extension_calendar_type_and_status_filters(client):
    _clear(client)
    _seed_extension(client, "com.studio.one", type="provider", status="installed", installed_at=_DAY_1)
    _seed_extension(client, "com.studio.two", type="capability", status="enabled", installed_at=_DAY_2)
    _seed_extension(client, "com.studio.three", type="ui", status="disabled", installed_at=_DAY_2)

    # A type filter narrows items and the whole-scope breakdown together.
    filtered = _calendar(client, type="capability").json()
    assert filtered["total_extensions"] == 1
    assert _type_counts(filtered["by_type"]) == [
        ("capability", 1),
        ("ui", 0),
        ("provider", 0),
        ("runtime", 0),
        ("bundle", 0),
    ]

    # A status filter narrows the same derivation.
    enabled = _calendar(client, status="enabled").json()
    assert enabled["total_extensions"] == 1
    assert [day["date"] for day in enabled["days"]] == ["2026-11-19"]


def test_extension_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    _seed_extension(client, "com.studio.one", type="provider", installed_at=_DAY_1)
    _seed_extension(client, "com.studio.two", type="ui", installed_at=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_extensions"] == 2
    assert _type_counts(body["by_type"]) == [
        ("capability", 0),
        ("ui", 1),
        ("provider", 1),
        ("runtime", 0),
        ("bundle", 0),
    ]
    assert body["newest_extension_at"].startswith("2026-11-20T12:00:00")


def test_extension_calendar_is_derived_live(client):
    _clear(client)

    assert _calendar(client).json()["total_extensions"] == 0

    _seed_extension(client, "com.studio.one", type="provider", installed_at=_DAY_1)
    first = _calendar(client).json()
    assert first["total_extensions"] == 1

    # A second installation on the same day increments the day count.
    _seed_extension(client, "com.studio.two", type="ui", installed_at=_DAY_1)
    second = _calendar(client).json()
    assert second["total_extensions"] == 2
    assert [day["count"] for day in second["days"]] == [2]

    # Removing the underlying records empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_extensions"] == 0
    assert after["days"] == []
    assert after["newest_extension_at"] is None


def test_extension_calendar_missing_install_time_excluded(client):
    _clear(client)
    _seed_extension(client, "com.studio.one", type="provider", installed_at=_DAY_1)
    # An installation without a recorded install time cannot be bucketed and is
    # skipped by the feed the calendar derives from.
    manifest = ExtensionManifest(
        id="com.studio.no-time",
        name="No time",
        version="1.0.0",
        publisher="Studio Platform",
        type="ui",
        requirements=ExtensionRequirements(app_versions=">=0.2.0"),
    )
    extension = Extension(manifest=manifest, status="installed", installed_at=None)
    client.app.state.store.put(
        Collections.EXTENSIONS,
        str(uuid5(NAMESPACE_URL, f"studio-extension:{manifest.id}")),
        extension.model_dump(mode="json"),
    )

    body = _calendar(client).json()
    assert body["total_extensions"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]


def test_extension_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"type": "not-a-type"},
        {"status": "not-a-status"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
