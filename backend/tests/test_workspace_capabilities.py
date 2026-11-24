"""Authoritative workspace capability-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"capabilities", "total", "by_status", "by_location", "generated_at"}
_ROW_KEYS = {
    "operation_id",
    "in_catalog",
    "catalog_title",
    "catalog_version",
    "provider_ids",
    "counts",
}
_COUNT_KEYS = {
    "total_providers",
    "available",
    "degraded",
    "unavailable",
    "locations",
    "schema_versions",
}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/capabilities", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/capabilities/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/capabilities/stats", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put_provider(
    client,
    provider_id,
    *,
    location="local",
    status="available",
    capabilities=(),
):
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


def _row(body, operation_id):
    return next(row for row in body["capabilities"] if row["operation_id"] == operation_id)


def test_workspace_capabilities_shape_and_zero_advertisements_on_empty_store(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    catalog_total = _stats(client).json()["total"]
    assert body["total"] == catalog_total
    assert catalog_total >= 1  # the versioned catalog is always present
    assert len(body["capabilities"]) == min(body["total"], 20)
    for row in body["capabilities"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        assert row["provider_ids"] == []
        assert row["counts"]["total_providers"] == 0
    assert all(bucket["count"] == 0 for bucket in body["by_status"])
    assert all(bucket["count"] == 0 for bucket in body["by_location"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_capabilities_rows_agree_with_single_capability_overview(client):
    _clear(client)
    _put_provider(
        client,
        "board",
        location="cloud",
        status="degraded",
        capabilities=[("text-to-image", ["1.0.0"])],
    )

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    row = _row(body, "text-to-image")
    overview = client.get(f"{PREFIX}/capabilities/text-to-image/overview").json()
    for key in ("operation_id", "in_catalog", "catalog_title", "catalog_version", "counts"):
        assert row[key] == overview[key], key
    assert row["provider_ids"] == [provider["provider_id"] for provider in overview["providers"]]
    assert row["provider_ids"] == ["board"]
    assert row["counts"]["total_providers"] == 1
    assert response.headers["X-Request-ID"]


def test_workspace_capabilities_deterministic_ascending_order_with_unique_rows(client):
    _clear(client)
    _put_provider(client, "zeta", capabilities=[("zzz-op", ["1.0.0"])])
    _put_provider(client, "alpha", capabilities=[("aaa-op", ["1.0.0"])])

    body = _board(client).json()
    ids = [row["operation_id"] for row in body["capabilities"]]
    assert ids == sorted(ids)
    assert len(ids) == len(set(ids)) == body["total"]


def test_workspace_capabilities_by_status_agrees_with_stats(client):
    _clear(client)
    _put_provider(client, "a", status="available", capabilities=[("text-to-image", ["1.0.0"])])
    _put_provider(client, "b", status="degraded", capabilities=[("text-to-image", ["1.0.0"])])
    _put_provider(client, "c", status="degraded", capabilities=[("image-to-image", ["1.0.0"])])

    body = _board(client).json()
    assert body["by_status"] == _stats(client).json()["by_status"]
    # The breakdown counts advertisements (provider x capability), not capabilities.
    assert sum(bucket["count"] for bucket in body["by_status"]) == 3

    scoped = _board(client, status="degraded").json()
    counts = {bucket["status"]: bucket["count"] for bucket in scoped["by_status"]}
    assert counts == {"available": 0, "degraded": 2, "unavailable": 0}
    # The status filter narrows only the breakdown; rows stay canonical.
    assert [row["operation_id"] for row in scoped["capabilities"]] == [
        row["operation_id"] for row in body["capabilities"]
    ]


def test_workspace_capabilities_by_location_agrees_with_stats(client):
    _clear(client)
    _put_provider(client, "a", location="local", capabilities=[("text-to-image", ["1.0.0"])])
    _put_provider(client, "b", location="cloud", capabilities=[("text-to-image", ["1.0.0"])])
    _put_provider(client, "c", location="cloud", capabilities=[("image-to-image", ["1.0.0"])])

    body = _board(client).json()
    assert body["by_location"] == _stats(client).json()["by_location"]
    assert sum(bucket["count"] for bucket in body["by_location"]) == 3

    scoped = _board(client, location="cloud").json()
    counts = {bucket["location"]: bucket["count"] for bucket in scoped["by_location"]}
    assert counts == {"local": 0, "studio": 0, "cloud": 2}
    assert [row["operation_id"] for row in scoped["capabilities"]] == [
        row["operation_id"] for row in body["capabilities"]
    ]


def test_workspace_capabilities_location_filter_narrows_breakdown_only(client):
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
    full = _board(client).json()

    body = _board(client, location="cloud").json()
    assert _row(body, "text-to-image")["provider_ids"] == ["cloud-degraded"]
    assert _row(body, "image-to-image")["provider_ids"] == ["local-available"]
    assert _row(body, "image-to-image")["in_catalog"] is True
    counts = {bucket["location"]: bucket["count"] for bucket in body["by_location"]}
    assert counts == {"local": 0, "studio": 0, "cloud": 1}
    # Filters narrow only the breakdown: rows and total stay canonical.
    assert body["total"] == full["total"]
    assert body["capabilities"] == full["capabilities"]


def test_workspace_capabilities_status_filter_narrows_breakdown_only(client):
    _clear(client)
    _put_provider(
        client, "up", status="available", capabilities=[("text-to-image", ["1.0.0"])]
    )
    _put_provider(
        client, "down", status="unavailable", capabilities=[("image-to-image", ["1.0.0"])]
    )
    full = _board(client).json()

    body = _board(client, status="unavailable").json()
    assert _row(body, "image-to-image")["provider_ids"] == ["down"]
    assert _row(body, "text-to-image")["provider_ids"] == ["up"]
    counts = {bucket["status"]: bucket["count"] for bucket in body["by_status"]}
    assert counts == {"available": 0, "degraded": 0, "unavailable": 1}
    assert body["total"] == full["total"]
    assert body["capabilities"] == full["capabilities"]


def test_workspace_capabilities_total_agrees_with_feed_and_stats_for_scopes(client):
    _clear(client)
    _put_provider(
        client,
        "a",
        location="local",
        status="available",
        capabilities=[("text-to-image", ["1.0.0"])],
    )
    _put_provider(
        client,
        "b",
        location="cloud",
        status="degraded",
        capabilities=[("image-to-image", ["1.0.0"])],
    )

    full = _board(client).json()
    unfiltered_total = full["total"]
    assert unfiltered_total == _feed(client).json()["total"]
    assert unfiltered_total == _stats(client).json()["total"]

    for params in (
        {"location": "cloud"},
        {"status": "available"},
        {"location": "cloud", "status": "degraded"},
    ):
        body = _board(client, **params).json()
        assert body["total"] == unfiltered_total
        assert body["capabilities"] == full["capabilities"]


def test_workspace_capabilities_limit_bounds_page_only(client):
    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["capabilities"]) == 2
    assert page["capabilities"] == full["capabilities"][:2]
    assert page["by_status"] == full["by_status"]
    assert page["by_location"] == full["by_location"]


def test_workspace_capabilities_is_derived_live_from_the_store(client):
    _clear(client)
    assert all(row["provider_ids"] == [] for row in _board(client).json()["capabilities"])

    _put_provider(client, "live", capabilities=[("text-to-image", ["1.0.0"])])
    assert _row(_board(client).json(), "text-to-image")["provider_ids"] == ["live"]

    client.app.state.store.delete(Collections.PROVIDERS, "live")
    assert _row(_board(client).json(), "text-to-image")["provider_ids"] == []


def test_workspace_capabilities_provider_only_capability(client):
    _clear(client)
    _put_provider(
        client,
        "custom",
        status="degraded",
        location="cloud",
        capabilities=[("custom-op", ["9.9.9"])],
    )

    body = _board(client).json()
    row = _row(body, "custom-op")
    assert row["in_catalog"] is False
    assert row["catalog_title"] is None
    assert row["catalog_version"] is None
    assert row["provider_ids"] == ["custom"]
    assert body["total"] == _stats(client).json()["total"]


def test_workspace_capabilities_invalid_filters_use_shared_422(client):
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
