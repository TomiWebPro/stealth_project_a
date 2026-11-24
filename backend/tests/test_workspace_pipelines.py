"""Authoritative workspace pipeline-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"chains", "total", "by_kind", "by_project", "generated_at"}
_ROW_KEYS = {
    "chain_id",
    "project_id",
    "project_name",
    "kind",
    "created_by",
    "created_at",
    "counts",
}
_COUNT_KEYS = {"jobs", "assets"}
_KIND_KEYS = {"kind", "chains", "jobs", "assets"}
_PROJECT_KEYS = {"project_id", "chains"}
_KINDS = ("training", "shot", "splat")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/pipelines", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/pipelines/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/pipelines/stats", params=params)


def _overview(client, chain_id):
    return client.get(f"{PREFIX}/pipelines/{chain_id}/overview")


def _clear(client):
    client.app.state.store.clear()


def _store(client):
    return client.app.state.store


def _seed_project(client, name="Board Project", project_id=None):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = utcnow()
    project = Project(
        id=project_id or uuid4(),
        org_id=uuid4(),
        name=name,
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    _store(client).put(
        Collections.PROJECTS, str(project.id), project.model_dump(mode="json")
    )
    return project


def _seed_training(client, project_id, *, created_at=None):
    from app.schemas.common import utcnow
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
        created_at=created_at or utcnow(),
        created_by=uuid4(),
    )
    _store(client).put(
        Collections.TRAINING_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _seed_shot(client, project_id, *, created_at=None):
    from app.schemas.common import utcnow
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
        created_at=created_at or utcnow(),
        created_by=uuid4(),
    )
    _store(client).put(
        Collections.SHOT_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _seed_splat(client, project_id, *, created_at=None):
    from app.schemas.common import utcnow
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
        created_at=created_at or utcnow(),
        created_by=uuid4(),
    )
    _store(client).put(
        Collections.SPLAT_CHAINS, str(chain.id), chain.model_dump(mode="json")
    )
    return chain


def _row(body, chain_id):
    return next(row for row in body["chains"] if row["chain_id"] == str(chain_id))


def test_workspace_pipelines_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["chains"] == []
    assert body["total"] == 0
    # by_kind is zero-filled over all three canonical kinds.
    assert [(bucket["kind"], bucket["chains"]) for bucket in body["by_kind"]] == [
        (kind, 0) for kind in _KINDS
    ]
    assert body["by_project"] == []
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_pipelines_shape_and_total(client):
    _clear(client)
    project = _seed_project(client)
    _seed_training(client, project.id)
    _seed_shot(client, project.id)
    _seed_splat(client, project.id)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    feed = _feed(client).json()
    stats = _stats(client).json()

    assert set(body) == _KEYS
    assert body["total"] == feed["total"] == stats["total_chains"] == 3
    assert len(body["chains"]) == min(body["total"], 20)
    for row in body["chains"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
    for bucket in body["by_kind"]:
        assert set(bucket) == _KIND_KEYS
    for bucket in body["by_project"]:
        assert set(bucket) == _PROJECT_KEYS
    assert body["by_kind"] == stats["by_kind"]
    assert body["by_project"] == stats["by_project"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_pipelines_rows_agree_with_single_chain_overview(client):
    _clear(client)
    project = _seed_project(client)
    chain = _seed_training(client, project.id)

    body = _board(client).json()
    row = _row(body, chain.id)
    overview = _overview(client, chain.id).json()
    assert overview["kind"] == "training"
    for key in (
        "chain_id",
        "project_id",
        "project_name",
        "kind",
        "created_by",
        "created_at",
        "counts",
    ):
        assert row[key] == overview[key], key
    assert row["counts"] == {"jobs": 2, "assets": 3}


def test_workspace_pipelines_deterministic_order_and_unique_rows(client):
    _clear(client)
    project = _seed_project(client)
    base = _seed_training(client, project.id)
    _seed_shot(client, project.id, created_at=base.created_at + timedelta(seconds=1))
    _seed_splat(client, project.id, created_at=base.created_at + timedelta(seconds=2))

    body = _board(client).json()
    order = [(row["created_at"], row["chain_id"]) for row in body["chains"]]
    assert order == sorted(order, reverse=True)
    ids = [row["chain_id"] for row in body["chains"]]
    assert len(ids) == len(set(ids)) == body["total"] == 3


def test_workspace_pipelines_project_scope_narrows_everything_together(client):
    _clear(client)
    project_a = _seed_project(client, name="A")
    project_b = _seed_project(client, name="B")
    _seed_training(client, project_a.id)
    _seed_shot(client, project_b.id)
    _seed_splat(client, project_b.id)

    full = _board(client).json()
    scoped = _board(client, project_id=str(project_b.id)).json()
    feed = _feed(client, project_id=str(project_b.id)).json()
    stats = _stats(client, project_id=str(project_b.id)).json()

    assert full["total"] == 3
    assert scoped["total"] == feed["total"] == stats["total_chains"] == 2
    assert [row["chain_id"] for row in scoped["chains"]] == [
        item["chain_id"] for item in feed["items"]
    ]
    assert all(row["project_id"] == str(project_b.id) for row in scoped["chains"])
    assert scoped["by_kind"] == stats["by_kind"]
    assert scoped["by_project"] == stats["by_project"]
    assert [bucket["project_id"] for bucket in scoped["by_project"]] == [
        str(project_b.id)
    ]
    assert scoped["chains"] != full["chains"]
    assert scoped["by_project"] != full["by_project"]


def test_workspace_pipelines_unknown_project_uses_shared_404(client):
    _clear(client)

    response = _board(client, project_id=str(uuid4()))
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_workspace_pipelines_limit_bounds_page_only(client):
    _clear(client)
    project = _seed_project(client)
    _seed_training(client, project.id)
    _seed_shot(client, project.id)
    _seed_splat(client, project.id)

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["chains"]) == 2
    assert page["chains"] == full["chains"][:2]
    assert page["by_kind"] == full["by_kind"]
    assert page["by_project"] == full["by_project"]


def test_workspace_pipelines_is_derived_live_from_the_store(client):
    _clear(client)
    project = _seed_project(client)
    assert _board(client).json()["total"] == 0

    chain = _seed_training(client, project.id)
    body = _board(client).json()
    assert body["total"] == 1
    assert _row(body, chain.id)["counts"] == {"jobs": 2, "assets": 3}

    _store(client).delete("training_chains", str(chain.id))
    body = _board(client).json()
    assert body["total"] == 0
    assert body["chains"] == []


def test_workspace_pipelines_invalid_inputs_use_shared_422(client):
    _clear(client)
    for params in (
        {"limit": "many"},
        {"project_id": "not-a-uuid"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
