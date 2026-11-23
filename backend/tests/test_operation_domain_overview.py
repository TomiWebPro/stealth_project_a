"""Authoritative operation-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from .conftest import PREFIX
from .test_operation_stats import _set_catalog, _spec

_KEYS = {
    "counts",
    "by_output_type",
    "by_input_type",
    "operations",
    "generated_at",
}
_COUNT_KEYS = {
    "total",
    "streaming",
    "with_provider",
    "without_provider",
    "total_settings",
    "unique_output_types",
}
_OPERATION_KEYS = {
    "operation_id",
    "title",
    "description",
    "schema_version",
    "input_types",
    "output_types",
    "settings_count",
    "streaming",
    "provider_ids",
    "provider_count",
}


def _overview(client, **params):
    return client.get(f"{PREFIX}/operations/overview", params=params)


def test_operation_domain_overview_agrees_with_stats_and_feed(client):
    response = _overview(client, limit=3)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["counts"]) == _COUNT_KEYS

    stats = client.get(f"{PREFIX}/operations/stats").json()
    feed = client.get(f"{PREFIX}/operations/feed", params={"limit": 50}).json()

    assert body["counts"] == {
        "total": stats["total"],
        "streaming": stats["streaming"],
        "with_provider": stats["with_provider"],
        "without_provider": stats["without_provider"],
        "total_settings": stats["total_settings"],
        "unique_output_types": stats["unique_output_types"],
    }
    assert body["by_output_type"] == stats["by_output_type"]
    assert body["by_input_type"] == stats["by_input_type"]
    assert body["counts"]["total"] == feed["total"]

    # operations is the bounded deterministic page from /operations/feed.
    assert [row["operation_id"] for row in body["operations"]] == [
        row["operation_id"] for row in feed["items"][:3]
    ]
    assert all(set(row) == _OPERATION_KEYS for row in body["operations"])
    assert body["generated_at"]


def test_operation_domain_overview_streaming_filter_narrows_whole_snapshot(client):
    body = _overview(client, streaming=True).json()
    feed = client.get(
        f"{PREFIX}/operations/feed", params={"streaming": "true"}
    ).json()

    assert body["counts"]["total"] == 1
    assert body["counts"]["streaming"] == 1
    assert body["counts"]["with_provider"] == 0
    assert [row["operation_id"] for row in body["operations"]] == [
        row["operation_id"] for row in feed["items"]
    ]
    assert all(row["streaming"] is True for row in body["operations"])
    # Whole-scope counts agree with the filtered feed total.
    assert body["counts"]["total"] == feed["total"]


def test_operation_domain_overview_provider_filter_narrows_whole_snapshot(client):
    body = _overview(client, provider_id="local-comfyui").json()
    feed = client.get(
        f"{PREFIX}/operations/feed", params={"provider_id": "local-comfyui"}
    ).json()

    assert body["counts"]["total"] == 2
    assert body["counts"]["with_provider"] == 2
    assert body["counts"]["without_provider"] == 0
    assert {row["operation_id"] for row in body["operations"]} == {
        "text-to-image",
        "image-to-image",
    }
    assert [row["operation_id"] for row in body["operations"]] == [
        row["operation_id"] for row in feed["items"]
    ]
    assert body["counts"]["total"] == feed["total"]


def test_operation_domain_overview_unknown_provider_is_zero_filled(client):
    response = _overview(client, provider_id="does-not-exist")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == _KEYS
    assert body["counts"] == {key: 0 for key in _COUNT_KEYS}
    assert body["by_output_type"] == []
    assert body["by_input_type"] == []
    assert body["operations"] == []
    assert body["generated_at"]


def test_operation_domain_overview_limit_bounds_only_the_page(client):
    stats = client.get(f"{PREFIX}/operations/stats").json()

    body = _overview(client, limit=1).json()
    assert len(body["operations"]) == 1
    # Totals and breakdowns are never bounded by the page.
    assert body["counts"]["total"] == stats["total"]
    assert body["by_output_type"] == stats["by_output_type"]
    assert body["by_input_type"] == stats["by_input_type"]


def test_operation_domain_overview_is_derived_live_from_catalog(client, monkeypatch):
    _set_catalog(monkeypatch, [])

    first = _overview(client).json()
    assert first["counts"]["total"] == 0
    assert first["by_output_type"] == []
    assert first["operations"] == []

    _set_catalog(
        monkeypatch,
        [
            _spec(
                "a",
                output_types=["image"],
                streaming=True,
                provider_ids=["p1"],
                settings=2,
            ),
            _spec("b", input_types=["image"], output_types=["video"]),
        ],
    )
    second = _overview(client).json()
    assert second["counts"]["total"] == 2
    assert second["counts"]["streaming"] == 1
    assert second["counts"]["with_provider"] == 1
    assert second["counts"]["total_settings"] == 2
    assert second["by_output_type"] == [
        {"asset_type": "image", "operations": 1},
        {"asset_type": "video", "operations": 1},
    ]
    assert [row["operation_id"] for row in second["operations"]] == ["a", "b"]


def test_operation_domain_overview_literal_route_wins_over_operation_id(client):
    response = _overview(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS

    # The templated detail route still resolves a regular operation id.
    detail = client.get(f"{PREFIX}/operations/text-to-text")
    assert detail.status_code == 200
    assert detail.json()["id"] == "text-to-text"


def test_operation_domain_overview_validation_errors(client):
    for params in (
        {"limit": 0},
        {"limit": 51},
        {"streaming": "maybe"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
