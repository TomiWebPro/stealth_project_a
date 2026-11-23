"""Authoritative capability-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from .conftest import PREFIX
from .test_capability_stats import _clear, _put_provider

_KEYS = {
    "counts",
    "by_status",
    "by_location",
    "capabilities",
    "generated_at",
}
_COUNT_KEYS = {
    "total",
    "in_catalog",
    "provider_only",
    "advertised",
    "unadvertised",
    "schema_aligned",
    "schema_drifted",
}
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


def _overview(client, **params):
    return client.get(f"{PREFIX}/capabilities/overview", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/capabilities/feed", params=params).json()


def _assert_partitions(counts):
    assert counts["total"] == counts["in_catalog"] + counts["provider_only"]
    assert counts["total"] == counts["advertised"] + counts["unadvertised"]
    assert counts["in_catalog"] == (
        counts["schema_aligned"] + counts["schema_drifted"] + counts["unadvertised"]
    )


def test_capability_domain_overview_agrees_with_stats_and_feed(client):
    response = _overview(client, limit=3)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS

    stats = client.get(f"{PREFIX}/capabilities/stats").json()
    feed = _feed(client, limit=50)
    assert body["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert body["by_status"] == stats["by_status"]
    assert body["by_location"] == stats["by_location"]
    _assert_partitions(body["counts"])

    # capabilities is the bounded deterministic page from /capabilities/feed.
    assert [row["operation_id"] for row in body["capabilities"]] == [
        row["operation_id"] for row in feed["items"][:3]
    ]
    assert all(set(row) == _ITEM_KEYS for row in body["capabilities"])
    # Whole-scope counts are never bounded by the page.
    assert body["counts"]["total"] == feed["total"]
    assert sum(bucket["count"] for bucket in body["by_status"]) == sum(
        row["provider_count"] for row in feed["items"]
    )


def test_capability_domain_overview_empty_provider_store_still_shows_catalog(client):
    _clear(client)
    body = _overview(client).json()

    # The versioned catalog is authoritative static data, not a store collection.
    assert body["counts"] == {
        "total": 10,
        "in_catalog": 10,
        "provider_only": 0,
        "advertised": 0,
        "unadvertised": 10,
        "schema_aligned": 0,
        "schema_drifted": 0,
    }
    assert body["by_status"] == [
        {"status": "available", "count": 0},
        {"status": "unavailable", "count": 0},
        {"status": "degraded", "count": 0},
    ]
    assert body["by_location"] == [
        {"location": "local", "count": 0},
        {"location": "studio", "count": 0},
        {"location": "cloud", "count": 0},
    ]
    assert [row["operation_id"] for row in body["capabilities"]] == [
        row["operation_id"] for row in _feed(client, limit=5)["items"]
    ]
    assert all(row["provider_count"] == 0 for row in body["capabilities"])
    assert body["generated_at"]


def test_capability_domain_overview_filters_narrow_every_view_identically(client):
    _clear(client)
    _put_provider(
        client,
        "cloud-degraded",
        location="cloud",
        status="degraded",
        capabilities=[("text-to-image", ["1.0.0"]), ("custom-op", ["9.9.9"])],
    )
    _put_provider(
        client,
        "local-available",
        location="local",
        status="available",
        capabilities=[("image-to-image", ["1.0.0"])],
    )

    cloud = _overview(client, location="cloud", limit=50).json()
    feed = _feed(client, location="cloud", limit=200)
    assert cloud["counts"]["total"] == feed["total"] == 11  # catalog + provider-only
    assert cloud["counts"]["in_catalog"] == 10
    assert cloud["counts"]["provider_only"] == 1
    assert cloud["counts"]["advertised"] == 2
    assert cloud["by_status"] == [
        {"status": "available", "count": 0},
        {"status": "unavailable", "count": 0},
        {"status": "degraded", "count": 2},
    ]
    assert [row["operation_id"] for row in cloud["capabilities"]] == [
        row["operation_id"] for row in feed["items"]
    ]
    assert sum(bucket["count"] for bucket in cloud["by_status"]) == sum(
        row["provider_count"] for row in feed["items"]
    )
    _assert_partitions(cloud["counts"])

    both = _overview(client, location="local", status="degraded", limit=50).json()
    assert both["counts"]["advertised"] == 0
    assert both["counts"]["unadvertised"] == 10
    assert both["counts"]["provider_only"] == 0
    assert both["by_status"] == [
        {"status": "available", "count": 0},
        {"status": "unavailable", "count": 0},
        {"status": "degraded", "count": 0},
    ]
    assert all(row["provider_count"] == 0 for row in both["capabilities"])
    assert [row["operation_id"] for row in both["capabilities"]] == [
        row["operation_id"] for row in _feed(client, location="local", status="degraded", limit=50)["items"]
    ]


def test_capability_domain_overview_limit_bounds_only_the_page(client):
    stats = client.get(f"{PREFIX}/capabilities/stats").json()
    full = _overview(client, limit=50).json()

    page = _overview(client, limit=1).json()
    assert len(page["capabilities"]) == 1
    assert page["capabilities"] == full["capabilities"][:1]
    # Totals, breakdowns and the schema split stay whole-scope.
    assert page["counts"] == {key: stats[key] for key in _COUNT_KEYS}
    assert page["counts"] == full["counts"]
    assert page["by_status"] == full["by_status"]
    assert page["by_location"] == full["by_location"]
    assert sum(bucket["count"] for bucket in page["by_status"]) == sum(
        bucket["count"] for bucket in stats["by_status"]
    )


def test_capability_domain_overview_is_derived_live_from_the_store(client):
    _clear(client)
    before = _overview(client).json()
    assert before["counts"]["advertised"] == 0
    assert all(row["provider_count"] == 0 for row in before["capabilities"])

    _put_provider(
        client,
        "live",
        capabilities=[("text-to-image", ["1.0.0"]), ("image-to-image", ["2.0.0"])],
    )
    after = _overview(client, limit=50).json()
    assert after["counts"]["advertised"] == 2
    assert after["counts"]["schema_aligned"] == 1
    assert after["counts"]["schema_drifted"] == 1
    assert after["counts"]["provider_only"] == 0
    assert sum(bucket["count"] for bucket in after["by_status"]) == 2
    by_id = {row["operation_id"]: row for row in after["capabilities"]}
    assert by_id["text-to-image"]["provider_ids"] == ["live"]
    assert by_id["image-to-image"]["schema_match"] is False

    _clear(client)
    restored = _overview(client).json()
    assert restored["counts"] == before["counts"]
    assert restored["capabilities"] == before["capabilities"]


def test_capability_domain_overview_literal_route_wins_over_nested_detail(client):
    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The nested single-capability route still resolves a regular operation id.
    detail = client.get(f"{PREFIX}/capabilities/text-to-image/overview")
    assert detail.status_code == 200
    assert "counts" in detail.json()


def test_capability_domain_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 51},
        {"location": "moon"},
        {"status": "sleeping"},
        {"location": "cloud", "status": "sleeping"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.json()["error"]["request_id"] == response.headers["X-Request-ID"]
