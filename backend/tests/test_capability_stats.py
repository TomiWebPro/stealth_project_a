"""Authoritative capability-catalog statistics endpoint tests (success + failure)."""

from __future__ import annotations

from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {
    "total",
    "in_catalog",
    "provider_only",
    "advertised",
    "unadvertised",
    "schema_aligned",
    "schema_drifted",
    "by_status",
    "by_location",
    "generated_at",
}
_ZERO_STATUSES = [
    {"status": "available", "count": 0},
    {"status": "unavailable", "count": 0},
    {"status": "degraded", "count": 0},
]
_ZERO_LOCATIONS = [
    {"location": "local", "count": 0},
    {"location": "studio", "count": 0},
    {"location": "cloud", "count": 0},
]


def _stats(client):
    return client.get(f"{PREFIX}/capabilities/stats")


def _clear(client):
    client.app.state.store.clear()


def _put_provider(client, provider_id, *, location="local", status="available", capabilities=()):
    """Write a Provider straight to the authoritative store."""
    from app.schemas.provider import Provider, ProviderCapability
    from app.storage.base import Collections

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


def _assert_partitions(body):
    """The emitted counts partition the known-capability union."""
    assert body["total"] == body["in_catalog"] + body["provider_only"]
    assert body["total"] == body["advertised"] + body["unadvertised"]
    assert body["in_catalog"] == (
        body["schema_aligned"] + body["schema_drifted"] + body["unadvertised"]
    )
    assert sum(bucket["count"] for bucket in body["by_status"]) == sum(
        bucket["count"] for bucket in body["by_location"]
    )


def test_capability_stats_derives_seed_catalog(client):
    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    # 10 catalog operations; the seed fleet advertises 7 of them, all at 1.0.0.
    assert body["total"] == 10
    assert body["in_catalog"] == 10
    assert body["provider_only"] == 0
    assert body["advertised"] == 7
    assert body["unadvertised"] == 3
    assert body["schema_aligned"] == 7
    assert body["schema_drifted"] == 0
    assert body["by_status"] == [
        {"status": "available", "count": 8},
        {"status": "unavailable", "count": 1},
        {"status": "degraded", "count": 1},
    ]
    assert body["by_location"] == [
        {"location": "local", "count": 4},
        {"location": "studio", "count": 2},
        {"location": "cloud", "count": 4},
    ]
    assert body["generated_at"]
    _assert_partitions(body)
    # Advertisement totals agree with the fleet stats derivation.
    assert sum(b["count"] for b in body["by_status"]) == client.get(
        f"{PREFIX}/providers/stats"
    ).json()["total_capabilities"]


def test_capability_stats_empty_provider_store_still_counts_catalog(client):
    """The versioned catalog is authoritative static data, not a store collection."""
    _clear(client)
    body = _stats(client).json()
    assert body["total"] == 10
    assert body["in_catalog"] == 10
    assert body["provider_only"] == 0
    assert body["advertised"] == 0
    assert body["unadvertised"] == 10
    assert body["schema_aligned"] == 0
    assert body["schema_drifted"] == 0
    assert body["by_status"] == _ZERO_STATUSES
    assert body["by_location"] == _ZERO_LOCATIONS
    assert body["generated_at"]
    _assert_partitions(body)


def test_capability_stats_provider_only_capability(client):
    """A capability advertised by a provider but absent from the catalog is counted."""
    _clear(client)
    _put_provider(
        client,
        "custom",
        status="degraded",
        location="cloud",
        capabilities=[("custom-op", ["9.9.9"])],
    )
    body = _stats(client).json()
    assert body["total"] == 11  # 10 catalog + 1 provider-only
    assert body["in_catalog"] == 10
    assert body["provider_only"] == 1
    assert body["advertised"] == 1
    assert body["unadvertised"] == 10
    assert body["schema_aligned"] == 0
    assert body["schema_drifted"] == 0  # provider-only has no catalog version to drift from
    assert body["by_status"] == [
        {"status": "available", "count": 0},
        {"status": "unavailable", "count": 0},
        {"status": "degraded", "count": 1},
    ]
    assert body["by_location"] == [
        {"location": "local", "count": 0},
        {"location": "studio", "count": 0},
        {"location": "cloud", "count": 1},
    ]
    _assert_partitions(body)


def test_capability_stats_schema_alignment_and_drift(client):
    """Advertised versions are compared against the catalog version per operation."""
    _clear(client)
    _put_provider(
        client,
        "aligned",
        capabilities=[("text-to-image", ["9.9.9", "1.0.0"])],
    )
    aligned = _stats(client).json()
    assert aligned["schema_aligned"] == 1
    assert aligned["schema_drifted"] == 0

    # Replace with a provider advertising only a stale version for the same op.
    _put_provider(
        client,
        "drifted",
        capabilities=[("text-to-image", ["0.1.0"])],
    )
    client.app.state.store.delete(Collections.PROVIDERS, "aligned")
    drifted = _stats(client).json()
    assert drifted["schema_aligned"] == 0
    assert drifted["schema_drifted"] == 1
    assert drifted["advertised"] == 1
    assert drifted["unadvertised"] == 9
    _assert_partitions(drifted)


def test_capability_stats_is_derived_live_from_the_store(client):
    _clear(client)
    before = _stats(client).json()
    assert before["advertised"] == 0

    _put_provider(
        client,
        "live",
        status="available",
        location="local",
        capabilities=[("text-to-image", ["1.0.0"]), ("image-to-image", ["1.0.0"])],
    )
    after = _stats(client).json()
    assert after["advertised"] == 2
    assert after["schema_aligned"] == 2
    assert after["by_location"][0] == {"location": "local", "count": 2}

    client.app.state.store.delete(Collections.PROVIDERS, "live")
    reverted = _stats(client).json()
    assert reverted["advertised"] == 0
    assert reverted["by_status"] == _ZERO_STATUSES
    assert reverted["by_location"] == _ZERO_LOCATIONS


def test_capability_stats_wrong_method_and_unknown_path_use_shared_envelope(client):
    """Failure paths keep the shared error envelope and request-id header."""
    wrong_method = client.post(f"{PREFIX}/capabilities/stats")
    assert wrong_method.status_code == 405
    body = wrong_method.json()
    assert set(body) == {"error"}
    assert body["error"]["code"]
    assert body["error"]["request_id"] == wrong_method.headers["X-Request-ID"]

    unknown = client.get(f"{PREFIX}/capabilities/no-such-path")
    assert unknown.status_code == 404
    body = unknown.json()
    assert set(body) == {"error"}
    assert body["error"]["code"]
    assert body["error"]["request_id"] == unknown.headers["X-Request-ID"]
