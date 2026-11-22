"""Authoritative pipeline-domain overview endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX
from .test_pipeline_calendar import (
    _clear,
    _seed_project,
    _seed_shot,
    _seed_splat,
    _seed_training,
)

_KEYS = {
    "counts",
    "by_kind",
    "by_project",
    "recent_chains",
    "newest_chain_at",
    "generated_at",
}
_KINDS = ["training", "shot", "splat"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)
_DAY_3 = datetime(2026, 11, 18, 7, 0, tzinfo=timezone.utc)


def _overview(client, **params):
    return client.get(f"{PREFIX}/pipelines/overview", params=params)


def test_pipeline_overview_empty_store_is_zero_filled(client):
    _clear(client)

    response = _overview(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["counts"] == {"chains": 0, "jobs": 0, "assets": 0}
    assert [(row["kind"], row["chains"]) for row in body["by_kind"]] == [
        (kind, 0) for kind in _KINDS
    ]
    assert body["by_project"] == []
    assert body["recent_chains"] == []
    assert body["newest_chain_at"] is None
    assert body["generated_at"]


def test_pipeline_overview_agrees_with_stats_and_feed(client):
    _clear(client)
    project = _seed_project(client)
    _seed_training(client, project.id, when=_DAY_1)
    _seed_shot(client, project.id, when=_DAY_2)
    _seed_splat(client, project.id, when=_DAY_3)

    response = _overview(client, recent_limit=2)
    assert response.status_code == 200
    body = response.json()

    stats = client.get(f"{PREFIX}/pipelines/stats").json()
    feed = client.get(f"{PREFIX}/pipelines/feed").json()

    # Counts and breakdowns describe the whole scope and match /pipelines/stats.
    assert body["counts"] == {
        "chains": stats["total_chains"],
        "jobs": stats["total_jobs"],
        "assets": stats["total_assets"],
    }
    assert body["by_kind"] == stats["by_kind"]
    assert body["by_project"] == stats["by_project"]
    assert body["counts"]["chains"] == 3

    # recent_chains is the bounded newest-first page from /pipelines/feed.
    assert [item["chain_id"] for item in body["recent_chains"]] == [
        item["chain_id"] for item in feed["items"][:2]
    ]
    assert body["newest_chain_at"] == feed["items"][0]["created_at"]

    # The feed item shape is reused verbatim, not re-invented here.
    assert set(body["recent_chains"][0]) == set(feed["items"][0])


def test_pipeline_overview_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, "First").id
    second = _seed_project(client, "Second").id
    _seed_training(client, first, when=_DAY_1)
    _seed_splat(client, second, when=_DAY_2)

    scoped = _overview(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["counts"]["chains"] == 1
    assert [(row["kind"], row["chains"]) for row in body["by_kind"]] == [
        ("training", 1),
        ("shot", 0),
        ("splat", 0),
    ]
    assert [row["project_id"] for row in body["by_project"]] == [str(first)]
    assert [item["chain_id"] for item in body["recent_chains"]]

    # The scoped snapshot agrees with the scoped stats/feed.
    stats = client.get(f"{PREFIX}/pipelines/stats", params={"project_id": str(first)}).json()
    assert body["counts"] == {
        "chains": stats["total_chains"],
        "jobs": stats["total_jobs"],
        "assets": stats["total_assets"],
    }

    unknown = _overview(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_pipeline_overview_recent_limit_bounds_only_recent_chains(client):
    _clear(client)
    project = _seed_project(client).id
    _seed_training(client, project, when=_DAY_1)
    _seed_shot(client, project, when=_DAY_2)
    _seed_splat(client, project, when=_DAY_3)

    body = _overview(client, recent_limit=1).json()
    assert len(body["recent_chains"]) == 1
    # Totals and the whole-scope breakdowns are never bounded by the page.
    assert body["counts"]["chains"] == 3
    assert [(row["kind"], row["chains"]) for row in body["by_kind"]] == [
        ("training", 1),
        ("shot", 1),
        ("splat", 1),
    ]
    assert body["newest_chain_at"] == body["recent_chains"][0]["created_at"]
    assert body["newest_chain_at"].startswith("2026-11-20T12:00:00")


def test_pipeline_overview_is_derived_live_from_the_store(client):
    _clear(client)
    project = _seed_project(client).id

    assert _overview(client).json()["counts"]["chains"] == 0

    _seed_training(client, project, when=_DAY_1)
    first = _overview(client).json()
    assert first["counts"]["chains"] == 1
    assert len(first["recent_chains"]) == 1

    _seed_shot(client, project, when=_DAY_1)
    second = _overview(client).json()
    assert second["counts"]["chains"] == 2
    assert len(second["recent_chains"]) == 2

    # Removing everything empties the snapshot again.
    _clear(client)
    after = _overview(client).json()
    assert after["counts"] == {"chains": 0, "jobs": 0, "assets": 0}
    assert after["recent_chains"] == []
    assert after["newest_chain_at"] is None


def test_pipeline_overview_validation_errors(client):
    _clear(client)
    for params in (
        {"recent_limit": 0},
        {"recent_limit": 51},
        {"project_id": "not-a-uuid"},
    ):
        response = _overview(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]


def test_pipeline_overview_literal_route_wins_over_chain_id(client):
    _clear(client)

    overview = _overview(client)
    assert overview.status_code == 200
    assert set(overview.json()) == _KEYS

    # The nested single-chain view is still reachable and is a different shape.
    chain = _seed_training(client, _seed_project(client).id, when=_DAY_1)
    nested = client.get(f"{PREFIX}/pipelines/{chain.id}/overview")
    assert nested.status_code == 200
    assert set(nested.json()) != _KEYS
