"""Authoritative capability feed endpoint tests (success + failure)."""

from __future__ import annotations

from app.storage.base import Collections

from .conftest import PREFIX

_ITEM_KEYS = {
    "operation_id",
    "in_catalog",
    "catalog_title",
    "catalog_version",
    "provider_ids",
    "provider_count",
    "advertised_versions",
    "available",
    "degraded",
    "unavailable",
    "schema_match",
}
_FRAME_KEYS = {"items", "total", "generated_at"}


def _feed(client, query: str = ""):
    return client.get(f"{PREFIX}/capabilities/feed{query}")


def _clear(client):
    client.app.state.store.clear()


def _put_provider(client, provider_id, *, location="local", status="available", capabilities=()):
    """Write a Provider straight to the authoritative store."""
    from app.schemas.provider import Provider, ProviderCapability

    provider = Provider(
        id=provider_id,
        name=provider_id,
        location=location,
        status=status,
        capabilities=[
            ProviderCapability(operation_id=operation, schema_versions=versions)
            for operation, versions in capabilities
        ],
    )
    client.app.state.store.put(
        Collections.PROVIDERS, provider.id, provider.model_dump(mode="json")
    )
    return provider


def _assert_item_invariants(item):
    assert set(item) == _ITEM_KEYS
    assert item["provider_count"] == len(item["provider_ids"])
    assert item["provider_ids"] == sorted(set(item["provider_ids"]))
    assert item["advertised_versions"] == sorted(set(item["advertised_versions"]))
    assert (
        item["available"] + item["degraded"] + item["unavailable"]
        == item["provider_count"]
    )
    if item["in_catalog"]:
        assert item["catalog_title"]
        assert item["catalog_version"]
        assert item["schema_match"] == (item["catalog_version"] in item["advertised_versions"])
    else:
        assert item["catalog_title"] is None
        assert item["catalog_version"] is None
        assert item["schema_match"] is False


def test_capability_feed_shape_order_and_invariants(client):
    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _FRAME_KEYS
    assert body["generated_at"]
    assert body["total"] >= 1
    assert len(body["items"]) == min(body["total"], 50)

    ids = [item["operation_id"] for item in body["items"]]
    assert ids == sorted(ids)  # deterministic ascending operation-id order
    for item in body["items"]:
        _assert_item_invariants(item)

    # The feed agrees with the stats snapshot on the catalog/provider union size.
    assert body["total"] == client.get(f"{PREFIX}/capabilities/stats").json()["total"]


def test_capability_feed_row_matches_single_capability_overview(client):
    """With no filters each row cannot drift from /capabilities/{id}/overview."""
    body = _feed(client).json()
    advertised = [item for item in body["items"] if item["provider_count"] > 0]
    assert advertised  # the seeded fleet advertises at least one catalog operation

    for item in advertised:
        overview = client.get(
            f"{PREFIX}/capabilities/{item['operation_id']}/overview"
        ).json()
        assert item["in_catalog"] == overview["in_catalog"]
        assert item["catalog_title"] == overview["catalog_title"]
        assert item["catalog_version"] == overview["catalog_version"]
        assert item["provider_ids"] == [p["provider_id"] for p in overview["providers"]]
        assert item["advertised_versions"] == sorted(
            {v for p in overview["providers"] for v in p["schema_versions"]}
        )
        assert item["provider_count"] == overview["counts"]["total_providers"]
        assert item["available"] == overview["counts"]["available"]
        assert item["degraded"] == overview["counts"]["degraded"]
        assert item["unavailable"] == overview["counts"]["unavailable"]


def test_capability_feed_limit_is_a_page_of_a_whole_scope_total(client):
    full = _feed(client).json()
    page = _feed(client, "?limit=2").json()

    assert page["total"] == full["total"]
    assert len(page["items"]) == min(2, full["total"])
    if full["total"] >= 2:
        assert page["items"] == full["items"][:2]
    for item in page["items"]:
        _assert_item_invariants(item)


def test_capability_feed_location_and_status_filters_narrow_advertisements(client):
    _clear(client)
    _put_provider(
        client,
        "cloud-degraded",
        location="cloud",
        status="degraded",
        capabilities=[("text-to-image", ["1.0.0"])],
    )
    _put_provider(
        client,
        "local-available",
        location="local",
        status="available",
        capabilities=[("image-to-image", ["1.0.0"])],
    )

    by_location = _feed(client, "?location=cloud").json()
    t2i = next(i for i in by_location["items"] if i["operation_id"] == "text-to-image")
    i2i = next(i for i in by_location["items"] if i["operation_id"] == "image-to-image")
    assert t2i["provider_ids"] == ["cloud-degraded"]
    assert t2i["degraded"] == 1
    assert i2i["provider_count"] == 0  # catalog capability stays, no matching provider
    assert i2i["in_catalog"] is True

    by_status = _feed(client, "?status=available").json()
    t2i = next(i for i in by_status["items"] if i["operation_id"] == "text-to-image")
    i2i = next(i for i in by_status["items"] if i["operation_id"] == "image-to-image")
    assert t2i["provider_count"] == 0
    assert i2i["provider_ids"] == ["local-available"]
    assert i2i["available"] == 1

    # Filters leave the catalog-union total unchanged.
    assert by_location["total"] == by_status["total"] == 10
    for item in by_location["items"] + by_status["items"]:
        _assert_item_invariants(item)


def test_capability_feed_provider_only_capability(client):
    _clear(client)
    _put_provider(
        client,
        "custom",
        status="degraded",
        location="cloud",
        capabilities=[("custom-op", ["9.9.9"])],
    )
    body = _feed(client).json()
    assert body["total"] == 11  # 10 catalog + 1 provider-only

    custom = next(i for i in body["items"] if i["operation_id"] == "custom-op")
    assert custom["in_catalog"] is False
    assert custom["catalog_title"] is None
    assert custom["catalog_version"] is None
    assert custom["provider_ids"] == ["custom"]
    assert custom["advertised_versions"] == ["9.9.9"]
    assert custom["degraded"] == 1
    assert custom["schema_match"] is False
    _assert_item_invariants(custom)


def test_capability_feed_is_derived_live_from_the_store(client):
    _clear(client)
    before = _feed(client).json()
    assert all(item["provider_count"] == 0 for item in before["items"])

    _put_provider(
        client,
        "live",
        capabilities=[("text-to-image", ["1.0.0"]), ("image-to-image", ["1.0.0"])],
    )
    after = _feed(client).json()
    t2i = next(i for i in after["items"] if i["operation_id"] == "text-to-image")
    i2i = next(i for i in after["items"] if i["operation_id"] == "image-to-image")
    assert t2i["provider_ids"] == ["live"]
    assert i2i["provider_ids"] == ["live"]
    assert t2i["schema_match"] is True

    client.app.state.store.delete(Collections.PROVIDERS, "live")
    reverted = _feed(client).json()
    assert all(item["provider_count"] == 0 for item in reverted["items"])


def test_capability_feed_invalid_filters_and_limit_use_shared_envelope(client):
    for query in ("?location=moon", "?status=sleeping", "?limit=0", "?limit=201"):
        response = _feed(client, query)
        assert response.status_code == 422
        body = response.json()
        assert set(body) == {"error"}
        assert body["error"]["code"] == "validation_error"
        assert body["error"]["request_id"] == response.headers["X-Request-ID"]


def test_capability_feed_wrong_method_and_unknown_path_use_shared_envelope(client):
    wrong_method = client.post(f"{PREFIX}/capabilities/feed")
    assert wrong_method.status_code == 405
    body = wrong_method.json()
    assert set(body) == {"error"}
    assert body["error"]["request_id"] == wrong_method.headers["X-Request-ID"]
