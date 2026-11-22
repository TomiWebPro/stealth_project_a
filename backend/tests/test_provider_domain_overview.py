"""Authoritative provider-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from .conftest import PREFIX
from .test_provider_stats import _clear, _put_provider

_KEYS = {
    "counts",
    "by_status",
    "by_location",
    "by_operation",
    "providers",
    "generated_at",
}
_COUNT_KEYS = {
    "total_providers",
    "available",
    "degraded",
    "unavailable",
    "total_capabilities",
    "unique_operations",
}
_PROVIDER_KEYS = {
    "provider_id",
    "name",
    "location",
    "status",
    "operation_ids",
    "capability_count",
}
_STATUSES = [
    {"status": "available", "count": 0},
    {"status": "unavailable", "count": 0},
    {"status": "degraded", "count": 0},
]
_LOCATIONS = [
    {"location": "local", "count": 0},
    {"location": "studio", "count": 0},
    {"location": "cloud", "count": 0},
]


def _overview(client, **params):
    return client.get(f"{PREFIX}/providers/overview", params=params)


def test_provider_domain_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS
    assert body["counts"] == {
        "total_providers": 0,
        "available": 0,
        "degraded": 0,
        "unavailable": 0,
        "total_capabilities": 0,
        "unique_operations": 0,
    }
    assert body["by_status"] == _STATUSES
    assert body["by_location"] == _LOCATIONS
    assert body["by_operation"] == []
    assert body["providers"] == []
    assert body["generated_at"]


def test_provider_domain_overview_agrees_with_stats_and_feed(client):
    # The repository seeds 5 providers on a fresh store.
    response = _overview(client, limit=3)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/providers/stats").json()
    feed = client.get(f"{PREFIX}/providers/feed", params={"limit": 50}).json()

    assert body["counts"] == {
        "total_providers": stats["total"],
        "available": stats["available"],
        "degraded": stats["degraded"],
        "unavailable": stats["unavailable"],
        "total_capabilities": stats["total_capabilities"],
        "unique_operations": stats["unique_operations"],
    }
    assert body["by_status"] == stats["by_status"]
    assert body["by_location"] == stats["by_location"]
    assert body["by_operation"] == stats["by_operation"]
    assert body["counts"]["total_providers"] == 5

    # providers is the bounded deterministic page from /providers/feed.
    assert [row["provider_id"] for row in body["providers"]] == [
        row["provider_id"] for row in feed["items"][:3]
    ]
    assert all(set(row) == _PROVIDER_KEYS for row in body["providers"])
    # The whole-scope counts are never bounded by the page.
    assert body["counts"]["total_providers"] == feed["total"]


def test_provider_domain_overview_location_and_status_filters(client):
    cloud = _overview(client, location="cloud").json()
    stats = client.get(f"{PREFIX}/providers/stats", params={"location": "cloud"}).json()
    feed = client.get(f"{PREFIX}/providers/feed", params={"location": "cloud"}).json()
    assert cloud["counts"]["total_providers"] == 2
    assert cloud["counts"] == {
        "total_providers": stats["total"],
        "available": stats["available"],
        "degraded": stats["degraded"],
        "unavailable": stats["unavailable"],
        "total_capabilities": stats["total_capabilities"],
        "unique_operations": stats["unique_operations"],
    }
    assert cloud["by_status"] == stats["by_status"]
    assert [row["provider_id"] for row in cloud["providers"]] == [
        row["provider_id"] for row in feed["items"]
    ]
    assert all(row["location"] == "cloud" for row in cloud["providers"])

    both = _overview(client, location="local", status="unavailable").json()
    assert both["counts"]["total_providers"] == 1
    assert both["by_operation"] == [
        {"operation_id": "text-to-text", "providers": 1, "available": 0}
    ]
    assert all(
        row["location"] == "local" and row["status"] == "unavailable"
        for row in both["providers"]
    )

    # A well-formed combination matching no provider is a valid zero-filled snapshot.
    none = _overview(client, location="studio", status="unavailable").json()
    assert none["counts"]["total_providers"] == 0
    assert none["by_status"] == _STATUSES
    assert none["providers"] == []


def test_provider_domain_overview_limit_bounds_only_the_page(client):
    stats = client.get(f"{PREFIX}/providers/stats").json()

    body = _overview(client, limit=1).json()
    assert len(body["providers"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total_providers"] == stats["total"]
    assert sum(row["count"] for row in body["by_status"]) == stats["total"]
    assert sum(row["count"] for row in body["by_location"]) == stats["total"]


def test_provider_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)

    first = _overview(client).json()
    assert first["counts"]["total_providers"] == 0
    assert first["providers"] == []

    _put_provider(client, "a", location="local", status="available", operations=("x", "y"))
    _put_provider(client, "b", location="cloud", status="degraded", operations=("x",))
    second = _overview(client).json()
    assert second["counts"]["total_providers"] == 2
    assert second["counts"]["total_capabilities"] == 3
    assert second["counts"]["unique_operations"] == 2
    assert second["by_operation"] == [
        {"operation_id": "x", "providers": 2, "available": 1},
        {"operation_id": "y", "providers": 1, "available": 1},
    ]
    assert [row["provider_id"] for row in second["providers"]] == ["a", "b"]

    _clear(client)
    after = _overview(client).json()
    assert after["counts"]["total_providers"] == 0
    assert after["providers"] == []


def test_provider_domain_overview_literal_route_wins_over_provider_id(client):
    _put_provider(client, "overview", location="local", status="available")

    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The templated detail route still resolves a regular provider id.
    detail = client.get(f"{PREFIX}/providers/overview").json()
    assert detail["counts"]["total_providers"] >= 1


def test_provider_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 51},
        {"location": "moon"},
        {"status": "sleeping"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.json()["error"]["request_id"] == response.headers["X-Request-ID"]
