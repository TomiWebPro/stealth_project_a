"""Authoritative workspace operation-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"operations", "total", "by_output_type", "by_input_type", "generated_at"}
_ROW_KEYS = {
    "operation_id",
    "title",
    "description",
    "schema_version",
    "input_types",
    "output_types",
    "setting_keys",
    "streaming",
    "provider_ids",
    "provider_bindings",
    "counts",
}
_COUNT_KEYS = {
    "settings",
    "input_types",
    "output_types",
    "provider_bindings",
    "matching_providers",
}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/operations", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/operations/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/operations/stats", params=params)


def _overview(client, operation_id):
    return client.get(f"{PREFIX}/operations/{operation_id}/overview")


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


def _row(body, operation_id):
    return next(row for row in body["operations"] if row["operation_id"] == operation_id)


def test_workspace_operations_shape_and_total(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    stats = _stats(client).json()
    assert body["total"] == stats["total"]
    assert body["total"] >= 1  # the versioned catalog is always present
    assert len(body["operations"]) == min(body["total"], 20)
    for row in body["operations"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
    assert body["by_output_type"] == stats["by_output_type"]
    assert body["by_input_type"] == stats["by_input_type"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_operations_rows_agree_with_single_operation_overview(client):
    _clear(client)
    _put_provider(
        client,
        "board",
        capabilities=[("text-to-image", ["1.0.0"])],
    )

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    for operation_id in ("text-to-image", "image-to-image", "text-to-text"):
        row = _row(body, operation_id)
        overview = _overview(client, operation_id).json()
        for key in (
            "operation_id",
            "title",
            "description",
            "schema_version",
            "input_types",
            "output_types",
            "setting_keys",
            "streaming",
            "provider_ids",
            "provider_bindings",
            "counts",
        ):
            assert row[key] == overview[key], (operation_id, key)
    # Provider bindings/counts are derived from the authoritative store.
    assert [b["provider_id"] for b in _row(body, "text-to-image")["provider_bindings"]] == [
        "board"
    ]
    assert _row(body, "text-to-image")["counts"]["provider_bindings"] == 1
    assert response.headers["X-Request-ID"]


def test_workspace_operations_deterministic_order_and_unique_rows(client):
    _clear(client)

    body = _board(client).json()
    order = [(row["title"], row["operation_id"]) for row in body["operations"]]
    assert order == sorted(order)  # canonical /operations/feed (title, operation_id)
    ids = [row["operation_id"] for row in body["operations"]]
    assert len(ids) == len(set(ids)) == body["total"]


def test_workspace_operations_streaming_filter_narrows_board(client):
    _clear(client)

    full = _board(client).json()
    body = _board(client, streaming=True).json()
    feed = _feed(client, streaming=True).json()

    assert feed["total"] == body["total"] == 1
    ids = [row["operation_id"] for row in body["operations"]]
    assert ids == [item["operation_id"] for item in feed["items"]] == ["text-to-text"]
    # Breakdowns describe the filtered scope and match the row's asset types.
    assert body["by_output_type"] == [{"asset_type": "document", "operations": 1}]
    assert body["by_input_type"] == []
    assert body["operations"] != full["operations"]
    assert body["by_output_type"] != full["by_output_type"]


def test_workspace_operations_provider_filter_narrows_board(client):
    _clear(client)

    full = _board(client).json()
    body = _board(client, provider_id="cloud-render").json()
    feed = _feed(client, provider_id="cloud-render").json()

    ids = [row["operation_id"] for row in body["operations"]]
    assert body["total"] == feed["total"] == 3
    assert ids == [item["operation_id"] for item in feed["items"]]
    assert set(ids) == {"text-to-image", "image-to-image", "image-to-video"}
    out = {bucket["asset_type"]: bucket["operations"] for bucket in body["by_output_type"]}
    assert out == {"image": 2, "video": 1}
    inb = {bucket["asset_type"]: bucket["operations"] for bucket in body["by_input_type"]}
    assert inb == {"image": 2}
    assert body["operations"] != full["operations"]


def test_workspace_operations_unknown_provider_yields_empty_scope(client):
    _clear(client)

    body = _board(client, provider_id="does-not-exist").json()
    assert body["operations"] == []
    assert body["total"] == 0
    assert body["by_output_type"] == []
    assert body["by_input_type"] == []


def test_workspace_operations_total_agrees_with_feed_for_scopes(client):
    _clear(client)
    _put_provider(
        client,
        "a",
        capabilities=[("text-to-image", ["1.0.0"])],
    )

    assert _board(client).json()["total"] == _feed(client).json()["total"]

    for params in (
        {"streaming": True},
        {"streaming": False},
        {"provider_id": "cloud-render"},
        {"streaming": True, "provider_id": "cloud-render"},
    ):
        body = _board(client, **params).json()
        feed = _feed(client, **params).json()
        assert body["total"] == feed["total"]
        assert [row["operation_id"] for row in body["operations"]] == [
            item["operation_id"] for item in feed["items"]
        ]


def test_workspace_operations_limit_bounds_page_only(client):
    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["operations"]) == 2
    assert page["operations"] == full["operations"][:2]
    assert page["by_output_type"] == full["by_output_type"]
    assert page["by_input_type"] == full["by_input_type"]


def test_workspace_operations_is_derived_live_from_the_store(client):
    _clear(client)
    assert _row(_board(client).json(), "text-to-image")["provider_bindings"] == []

    _put_provider(client, "live", capabilities=[("text-to-image", ["1.0.0"])])
    row = _row(_board(client).json(), "text-to-image")
    assert [b["provider_id"] for b in row["provider_bindings"]] == ["live"]
    assert row["counts"]["provider_bindings"] == 1

    client.app.state.store.delete(Collections.PROVIDERS, "live")
    assert _row(_board(client).json(), "text-to-image")["provider_bindings"] == []


def test_workspace_operations_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"streaming": "many"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
