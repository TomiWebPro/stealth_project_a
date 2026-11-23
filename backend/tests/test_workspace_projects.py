"""Authoritative workspace project-board endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {"projects", "total", "by_lifecycle", "generated_at"}
_ROW_KEYS = {
    "project_id",
    "project_name",
    "lifecycle",
    "created_at",
    "counts",
    "ready",
    "issues",
}
_COUNT_KEYS = {
    "assets",
    "conversations",
    "jobs",
    "comments",
    "publishes",
    "versions",
    "collaborators",
}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/projects", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name, *, archived=False):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    project = created.json()
    if archived:
        updated = client.patch(
            f"{PREFIX}/projects/{project['id']}", json={"archived": True}
        )
        assert updated.status_code == 200, updated.text
        project = updated.json()
    return project


def _asset(client, project_id, name, *, deleted=False):
    from app.schemas.asset import Asset
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    asset = Asset(
        id=uuid4(),
        project_id=UUID(project_id),
        type="image",
        name=name,
        storage={
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 0,
            "content_type": "image/png",
        },
        tags=[],
        creator_id=uuid4(),
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    if deleted:
        asset.status = "deleted"
    client.app.state.store.put(
        Collections.ASSETS, str(asset.id), asset.model_dump(mode="json")
    )
    return asset


def _job(client, project_id, *, status="queued"):
    from app.schemas.common import utcnow
    from app.schemas.operation import Job
    from app.storage.base import Collections

    job = Job(
        id=uuid4(),
        project_id=UUID(project_id),
        operation_id="text-to-text",
        schema_version="1.0.0",
        status=status,
        created_by=uuid4(),
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.JOBS, str(job.id), job.model_dump(mode="json")
    )
    return job


def _provider(client):
    from app.schemas.provider import Provider
    from app.storage.base import Collections

    provider = Provider(id="local-a", name="Local A", location="local", status="available")
    client.app.state.store.put(
        Collections.PROVIDERS, provider.id, provider.model_dump(mode="json")
    )
    return provider


def test_workspace_projects_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["projects"] == []
    assert body["total"] == 0
    assert body["by_lifecycle"] == [
        {"lifecycle": "active", "count": 0},
        {"lifecycle": "archived", "count": 0},
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_projects_rows_agree_with_canonical_endpoints(client):
    _clear(client)
    project = _project(client, "Alpha")
    _asset(client, project["id"], "live")
    _asset(client, project["id"], "gone", deleted=True)  # excluded everywhere
    _job(client, project["id"])
    _provider(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["projects"]) == 1
    row = body["projects"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS

    overview = client.get(f"{PREFIX}/projects/{project['id']}/overview").json()
    health = client.get(
        f"{PREFIX}/workspace/health", params={"project_id": project["id"]}
    ).json()
    assert row["lifecycle"] == overview["lifecycle"]
    assert row["counts"] == overview["counts"]
    assert row["ready"] == health["ready"]
    assert row["issues"] == health["issues"]
    # Soft-deleted assets are excluded, matching the single-project endpoints.
    assert row["counts"]["assets"] == 1
    assert row["ready"] is True  # an available provider, no failed jobs, within quota


def test_workspace_projects_newest_first_with_stable_tiebreak(client):
    _clear(client)
    ids = []
    for index in range(4):
        ids.append(_project(client, f"Project {index}")["id"])

    rows = _board(client).json()["projects"]
    # Ordering is by (created_at, id) descending, using the row's own values.
    assert [row["project_id"] for row in rows] == [
        row["project_id"]
        for row in sorted(
            rows,
            key=lambda row: (row["created_at"], str(row["project_id"])),
            reverse=True,
        )
    ]
    assert {row["project_id"] for row in rows} == set(ids)


def test_workspace_projects_status_filter_and_lifecycle_breakdown(client):
    _clear(client)
    active_a = _project(client, "Active A")
    _project(client, "Archived A", archived=True)
    active_b = _project(client, "Active B")
    _project(client, "Archived B", archived=True)

    all_body = _board(client).json()
    assert all_body["total"] == 4
    assert all_body["by_lifecycle"] == [
        {"lifecycle": "active", "count": 2},
        {"lifecycle": "archived", "count": 2},
    ]
    assert {row["lifecycle"] for row in all_body["projects"]} == {"active", "archived"}

    active_body = _board(client, status="active").json()
    assert active_body["total"] == 2
    assert active_body["by_lifecycle"] == [
        {"lifecycle": "active", "count": 2},
        {"lifecycle": "archived", "count": 0},
    ]
    assert {row["project_id"] for row in active_body["projects"]} == {
        active_a["id"],
        active_b["id"],
    }
    assert all(row["lifecycle"] == "active" for row in active_body["projects"])

    archived_body = _board(client, status="archived").json()
    assert archived_body["total"] == 2
    assert archived_body["by_lifecycle"][1]["count"] == 2
    assert all(row["lifecycle"] == "archived" for row in archived_body["projects"])


def test_workspace_projects_limit_bounds_page_only(client):
    _clear(client)
    for index in range(4):
        _project(client, f"Project {index}")

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["projects"]) == 2
    # Whole-scope counters are never bounded by the page.
    assert body["total"] == 4
    assert body["by_lifecycle"] == [
        {"lifecycle": "active", "count": 4},
        {"lifecycle": "archived", "count": 0},
    ]


def test_workspace_projects_invalid_status_uses_shared_422(client):
    _clear(client)
    response = _board(client, status="paused")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert response.headers["X-Request-ID"]


def test_workspace_projects_failed_jobs_surface_as_advisory_issues(client):
    _clear(client)
    project = _project(client, "Alpha")
    _job(client, project["id"], status="failed")
    _provider(client)

    row = _board(client).json()["projects"][0]
    assert row["counts"]["jobs"] == 1
    assert "failed_jobs_present" in row["issues"]
    # Failed jobs are advisory: readiness is not blocked by them.
    assert row["ready"] is True


def test_workspace_projects_health_signal_is_project_scoped(client):
    _clear(client)
    noisy = _project(client, "Noisy")
    clean = _project(client, "Clean")
    _job(client, noisy["id"], status="failed")
    _provider(client)

    rows = {row["project_id"]: row for row in _board(client).json()["projects"]}
    assert "failed_jobs_present" in rows[noisy["id"]]["issues"]
    assert "failed_jobs_present" not in rows[clean["id"]]["issues"]
    assert rows[clean["id"]]["counts"]["jobs"] == 0
    # Provider health stays workspace-wide for every row.
    assert rows[noisy["id"]]["ready"] is True
    assert rows[clean["id"]]["ready"] is True
