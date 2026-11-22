"""Authoritative pipeline calendar endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "days",
    "total",
    "total_chains",
    "by_kind",
    "newest_chain_at",
    "generated_at",
}
_KINDS = ["training", "shot", "splat"]

_DAY_1 = datetime(2026, 11, 20, 12, 0, tzinfo=timezone.utc)
_DAY_2 = datetime(2026, 11, 19, 9, 0, tzinfo=timezone.utc)


def _calendar(client, **params):
    return client.get(f"{PREFIX}/pipelines/calendar", params=params)


def _clear(client):
    client.app.state.store.clear()


def _seed_project(client, name="Pipeline Calendar Project"):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = utcnow()
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.PROJECTS, str(project.id), project.model_dump(mode="json")
    )
    return project


def _seed_training(client, project_id, *, when):
    from app.storage.base import Collections
    from app.training import LoraChain

    chain = LoraChain(
        id=uuid4(),
        project_id=project_id,
        dataset_asset_id=uuid4(),
        config_asset_id=uuid4(),
        lora_asset_id=uuid4(),
        job_ids=[uuid4(), uuid4()],
        yaml="job: x",
        config_hash="abc",
        created_at=when,
        created_by=uuid4(),
    )
    client.app.state.store.put(
        Collections.TRAINING_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _seed_shot(client, project_id, *, when):
    from app.shots import ShotChain
    from app.storage.base import Collections

    chain = ShotChain(
        id=uuid4(),
        project_id=project_id,
        shot_token="s01_c01",
        job_id=uuid4(),
        video_asset_id=uuid4(),
        mounted_loras=[],
        operation_id="flf2v",
        created_at=when,
        created_by=uuid4(),
    )
    client.app.state.store.put(
        Collections.SHOT_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _seed_splat(client, project_id, *, when):
    from app.splat import SplatChain
    from app.storage.base import Collections

    chain = SplatChain(
        id=uuid4(),
        project_id=project_id,
        scene_asset_id=uuid4(),
        model_asset_id=uuid4(),
        splat_asset_id=uuid4(),
        job_ids=[uuid4(), uuid4()],
        camera_path=[],
        smoke=True,
        created_at=when,
        created_by=uuid4(),
    )
    client.app.state.store.put(
        Collections.SPLAT_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _kind_counts(entries):
    return [(entry["kind"], entry["count"]) for entry in entries]


def test_pipeline_calendar_empty_store_is_zero_filled(client):
    _clear(client)

    response = _calendar(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["days"] == []
    assert body["total"] == 0
    assert body["total_chains"] == 0
    assert _kind_counts(body["by_kind"]) == [(k, 0) for k in _KINDS]
    assert body["newest_chain_at"] is None
    assert body["generated_at"]


def test_pipeline_calendar_groups_by_day_and_derives_totals(client):
    _clear(client)
    project = _seed_project(client)
    # Day 1: a training chain and a shot chain.
    _seed_training(client, project.id, when=_DAY_1)
    _seed_shot(client, project.id, when=_DAY_1)
    # Day 2: one splat chain.
    _seed_splat(client, project.id, when=_DAY_2)

    response = _calendar(client)
    assert response.status_code == 200
    body = response.json()

    assert [day["date"] for day in body["days"]] == ["2026-11-20", "2026-11-19"]
    assert [day["count"] for day in body["days"]] == [2, 1]
    assert set(body["days"][0]) == {"date", "count", "by_kind"}
    assert _kind_counts(body["days"][0]["by_kind"]) == [
        ("training", 1),
        ("shot", 1),
        ("splat", 0),
    ]
    assert _kind_counts(body["days"][1]["by_kind"]) == [
        ("training", 0),
        ("shot", 0),
        ("splat", 1),
    ]
    assert body["total"] == 2
    assert body["total_chains"] == 3
    assert _kind_counts(body["by_kind"]) == [("training", 1), ("shot", 1), ("splat", 1)]

    # The calendar agrees with the authoritative feed it derives from.
    feed = client.get(f"{PREFIX}/pipelines/feed").json()
    assert body["total_chains"] == feed["total"]
    assert body["newest_chain_at"] == feed["items"][0]["created_at"]


def test_pipeline_calendar_project_scope_and_unknown_project(client):
    _clear(client)
    first = _seed_project(client, "First").id
    second = _seed_project(client, "Second").id
    _seed_training(client, first, when=_DAY_1)
    _seed_splat(client, second, when=_DAY_2)

    scoped = _calendar(client, project_id=first)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total_chains"] == 1
    assert body["total"] == 1
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    assert _kind_counts(body["by_kind"]) == [("training", 1), ("shot", 0), ("splat", 0)]

    unknown = _calendar(client, project_id=uuid4())
    assert unknown.status_code == 404
    assert unknown.json()["error"]["code"] == "project_not_found"
    assert unknown.headers["X-Request-ID"]


def test_pipeline_calendar_kind_filter(client):
    _clear(client)
    project = _seed_project(client).id
    _seed_training(client, project, when=_DAY_1)
    _seed_shot(client, project, when=_DAY_2)

    training = _calendar(client, kind="training").json()
    assert training["total_chains"] == 1
    assert _kind_counts(training["by_kind"]) == [("training", 1), ("shot", 0), ("splat", 0)]

    shot = _calendar(client, kind="shot").json()
    assert shot["total_chains"] == 1
    assert _kind_counts(shot["by_kind"]) == [("training", 0), ("shot", 1), ("splat", 0)]
    assert [day["date"] for day in shot["days"]] == ["2026-11-19"]


def test_pipeline_calendar_limit_bounds_active_days_only(client):
    _clear(client)
    project = _seed_project(client).id
    _seed_training(client, project, when=_DAY_1)
    _seed_splat(client, project, when=_DAY_2)

    body = _calendar(client, limit=1).json()
    assert [day["date"] for day in body["days"]] == ["2026-11-20"]
    # Totals and the whole-scope breakdown are never bounded by the page.
    assert body["total"] == 2
    assert body["total_chains"] == 2
    assert _kind_counts(body["by_kind"]) == [("training", 1), ("shot", 0), ("splat", 1)]
    assert body["newest_chain_at"].startswith("2026-11-20T12:00:00")


def test_pipeline_calendar_is_derived_live(client):
    _clear(client)
    project = _seed_project(client).id

    assert _calendar(client).json()["total_chains"] == 0

    _seed_training(client, project, when=_DAY_1)
    first = _calendar(client).json()
    assert first["total_chains"] == 1

    # A chain on the same day increments the day count and adds its kind bucket.
    _seed_shot(client, project, when=_DAY_1)
    second = _calendar(client).json()
    assert second["total_chains"] == 2
    assert [day["count"] for day in second["days"]] == [2]
    assert _kind_counts(second["by_kind"]) == [("training", 1), ("shot", 1), ("splat", 0)]

    # Removing everything empties the calendar again.
    client.app.state.store.clear()
    after = _calendar(client).json()
    assert after["total_chains"] == 0
    assert after["days"] == []
    assert after["newest_chain_at"] is None


def test_pipeline_calendar_validation_errors(client):
    _clear(client)
    for params in (
        {"limit": 0},
        {"limit": 366},
        {"project_id": "not-a-uuid"},
        {"kind": "not-a-kind"},
    ):
        response = _calendar(client, **params)
        assert response.status_code == 422, params
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
