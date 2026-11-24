"""Authoritative workspace provider-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from app.schemas.provider import Provider, ProviderCapability
from app.storage.base import Collections

from .conftest import PREFIX

_LOCATIONS = ("local", "studio", "cloud")
_STATUSES = ("available", "unavailable", "degraded")
_KEYS = {"providers", "total", "by_status", "by_location", "generated_at"}
_ROW_KEYS = {"provider_id", "name", "location", "status", "operation_ids", "counts"}
_COUNT_KEYS = {"capabilities", "advertised_operations", "catalog_operations", "schema_versions"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/providers", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_provider(
    client,
    name="Provider",
    *,
    provider_id=None,
    location="local",
    status="available",
    operations=(),
):
    provider = Provider(
        id=provider_id or f"provider-{name}",
        name=name,
        location=location,
        status=status,
        capabilities=[
            ProviderCapability(operation_id=operation, schema_versions=["1.0.0"])
            for operation in operations
        ],
    )
    client.app.state.store.put(
        Collections.PROVIDERS, provider.id, provider.model_dump(mode="json")
    )
    return provider


def test_workspace_providers_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["providers"] == []
    assert body["total"] == 0
    assert [bucket["status"] for bucket in body["by_status"]] == list(_STATUSES)
    assert all(bucket["count"] == 0 for bucket in body["by_status"])
    assert [bucket["location"] for bucket in body["by_location"]] == list(_LOCATIONS)
    assert all(bucket["count"] == 0 for bucket in body["by_location"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_providers_rows_agree_with_single_provider_overview(client):
    _clear(client)
    provider = _seed_provider(
        client,
        "Board",
        provider_id="board-1",
        location="cloud",
        status="degraded",
        operations=("text-to-image", "upscale"),
    )

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["providers"]) == 1
    row = body["providers"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    assert row["counts"]["capabilities"] == 2
    overview = client.get(f"{PREFIX}/providers/{provider.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_providers_deterministic_ascending_order_with_unique_rows(client):
    _clear(client)
    _seed_provider(client, "Zulu", provider_id="z-1")
    _seed_provider(client, "Alpha", provider_id="a-2", operations=("lora-train",))

    body = _board(client).json()
    assert [row["provider_id"] for row in body["providers"]] == ["a-2", "z-1"]
    assert len({row["provider_id"] for row in body["providers"]}) == body["total"] == 2


def test_workspace_providers_tie_break_by_provider_id(client):
    _clear(client)
    _seed_provider(client, "Same", provider_id="b")
    _seed_provider(client, "Same", provider_id="a")

    assert [row["provider_id"] for row in _board(client).json()["providers"]] == ["a", "b"]


def test_workspace_providers_by_status_agrees_with_stats(client):
    _clear(client)
    _seed_provider(client, "A", provider_id="a", status="available")
    _seed_provider(client, "B", provider_id="b", status="degraded")
    _seed_provider(client, "C", provider_id="c", status="degraded")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/providers/stats").json()
    assert body["total"] == stats["total"] == 3
    assert body["by_status"] == stats["by_status"]
    assert sum(bucket["count"] for bucket in body["by_status"]) == body["total"]


def test_workspace_providers_by_location_agrees_with_stats(client):
    _clear(client)
    _seed_provider(client, "A", provider_id="a", location="local")
    _seed_provider(client, "B", provider_id="b", location="cloud")
    _seed_provider(client, "C", provider_id="c", location="cloud")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/providers/stats").json()
    assert body["by_location"] == stats["by_location"]
    assert sum(bucket["count"] for bucket in body["by_location"]) == body["total"]


def test_workspace_providers_location_filter_narrows_scope(client):
    _clear(client)
    _seed_provider(client, "A", provider_id="a", location="local")
    _seed_provider(client, "B", provider_id="b", location="cloud")

    matching = _board(client, location="cloud")
    assert matching.status_code == 200, matching.text
    body = matching.json()
    assert body["total"] == 1
    assert body["providers"][0]["provider_id"] == "b"
    assert sum(bucket["count"] for bucket in body["by_location"]) == 1

    empty = _board(client, location="studio")
    assert empty.status_code == 200, empty.text
    assert empty.json()["total"] == 0
    assert empty.json()["providers"] == []


def test_workspace_providers_status_filter_narrows_scope(client):
    _clear(client)
    _seed_provider(client, "A", provider_id="a", status="available")
    _seed_provider(client, "B", provider_id="b", status="unavailable")

    matching = _board(client, status="unavailable")
    assert matching.status_code == 200, matching.text
    body = matching.json()
    assert body["total"] == 1
    assert body["providers"][0]["status"] == "unavailable"
    assert sum(bucket["count"] for bucket in body["by_status"]) == 1


def test_workspace_providers_total_agrees_with_feed_for_scopes(client):
    _clear(client)
    _seed_provider(client, "A", provider_id="a", location="local", status="available")
    _seed_provider(client, "B", provider_id="b", location="cloud", status="degraded")
    _seed_provider(client, "C", provider_id="c", location="cloud", status="available")

    for params in (
        {},
        {"location": "cloud"},
        {"status": "available"},
        {"location": "cloud", "status": "available"},
    ):
        assert _board(client, **params).json()["total"] == _feed(client, **params).json()["total"]


def _feed(client, **params):
    return client.get(f"{PREFIX}/providers/feed", params=params)


def test_workspace_providers_limit_bounds_page_only(client):
    _clear(client)
    for index in range(4):
        _seed_provider(client, f"P{index}", provider_id=f"p-{index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["providers"]) == 2
    assert body["total"] == 4
    assert sum(bucket["count"] for bucket in body["by_status"]) == 4


def test_workspace_providers_is_derived_live_from_the_store(client):
    _clear(client)
    assert _board(client).json()["total"] == 0

    provider = _seed_provider(client, "Live", provider_id="live", operations=("upscale",))
    body = _board(client).json()
    assert body["total"] == 1
    assert body["providers"][0]["provider_id"] == provider.id

    client.app.state.store.delete(Collections.PROVIDERS, provider.id)
    assert _board(client).json()["total"] == 0


def test_workspace_providers_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"location": "moon"},
        {"status": "sleeping"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
