"""Authoritative workspace operational-health endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import UUID, uuid4

from .conftest import PREFIX

_KEYS = {
    "providers",
    "jobs",
    "storage",
    "extensions",
    "issues",
    "ready",
    "generated_at",
}
_PROVIDER_KEYS = {"total", "available", "degraded", "unavailable"}
_JOB_KEYS = {"total", "queued", "running", "failed", "active"}
_STORAGE_KEYS = {"used_bytes", "quota_bytes", "utilization", "over_quota", "object_count"}
_EXTENSION_KEYS = {"installed", "enabled", "signed", "verified"}


def _health(client, **params):
    return client.get(f"{PREFIX}/workspace/health", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201, response.text
    return response.json()


def _asset(client, project_id, name, *, size_bytes=0):
    payload = {
        "project_id": project_id,
        "type": "image",
        "name": name,
        "storage": {
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": size_bytes,
            "content_type": "image/png",
        },
        "tags": [],
    }
    response = client.post(f"{PREFIX}/assets/register", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _job(client, project_id, *, status="queued"):
    from app.schemas.common import utcnow
    from app.schemas.operation import Job
    from app.storage.base import Collections

    job = Job(
        id=uuid4(),
        project_id=UUID(project_id),
        operation_id="text-to-text",
        schema_version="1.0.0",
        status=status,  # type: ignore[arg-type]
        created_by=uuid4(),
        created_at=utcnow(),
    )
    client.app.state.store.put(
        Collections.JOBS, str(job.id), job.model_dump(mode="json")
    )
    return job


def _provider_counts(client):
    providers = client.get(f"{PREFIX}/providers").json()
    return {
        "total": len(providers),
        "available": sum(1 for p in providers if p["status"] == "available"),
        "degraded": sum(1 for p in providers if p["status"] == "degraded"),
        "unavailable": sum(1 for p in providers if p["status"] == "unavailable"),
    }


def test_workspace_health_empty_store_is_zero_filled(client):
    _clear(client)

    response = _health(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert set(body["providers"]) == _PROVIDER_KEYS
    assert set(body["jobs"]) == _JOB_KEYS
    assert set(body["storage"]) == _STORAGE_KEYS
    assert set(body["extensions"]) == _EXTENSION_KEYS
    assert body["providers"] == {
        "total": 0,
        "available": 0,
        "degraded": 0,
        "unavailable": 0,
    }
    assert body["jobs"] == {
        "total": 0,
        "queued": 0,
        "running": 0,
        "failed": 0,
        "active": 0,
    }
    assert body["storage"]["used_bytes"] == 0
    assert body["storage"]["object_count"] == 0
    assert body["storage"]["over_quota"] is False
    assert body["extensions"] == {
        "installed": 0,
        "enabled": 0,
        "signed": 0,
        "verified": 0,
    }
    assert "no_available_provider" in body["issues"]
    assert body["ready"] is False
    assert body["generated_at"]


def test_workspace_health_seeded_workspace_is_ready(client):
    response = _health(client)
    assert response.status_code == 200
    body = response.json()

    assert body["providers"] == _provider_counts(client)
    assert body["providers"]["available"] > 0
    assert body["issues"] == []
    assert body["ready"] is True
    assert body["jobs"]["total"] == 0
    assert body["storage"]["used_bytes"] == 0
    assert body["storage"]["utilization"] == 0.0


def test_workspace_health_counts_jobs_storage_and_extensions(client):
    project = _project(client, "Health")
    _asset(client, project["id"], "A", size_bytes=100)
    _asset(client, project["id"], "B", size_bytes=300)
    _job(client, project["id"], status="queued")
    _job(client, project["id"], status="running")
    _job(client, project["id"], status="failed")

    installed = client.post(
        f"{PREFIX}/extensions/install",
        json={
            "extension_id": "com.studio.blender-export",
            "accepted_permissions": ["assets.read", "storage.write"],
        },
    )
    assert installed.status_code == 201, installed.text
    extension_id = installed.json()["extension_id"]
    assert client.post(f"{PREFIX}/extensions/{extension_id}/enable").status_code == 200

    body = _health(client).json()
    assert body["jobs"] == {
        "total": 3,
        "queued": 1,
        "running": 1,
        "failed": 1,
        "active": 2,
    }
    assert body["storage"]["used_bytes"] == 400
    assert body["storage"]["object_count"] == 2
    assert body["storage"]["over_quota"] is False
    assert body["extensions"]["installed"] >= 1
    assert body["extensions"]["enabled"] >= 1
    assert "failed_jobs_present" in body["issues"]
    # Failed jobs are advisory: with an available provider and storage within
    # quota the workspace remains ready.
    assert "no_available_provider" not in body["issues"]
    assert "storage_over_quota" not in body["issues"]
    assert body["ready"] is True


def test_workspace_health_project_scope_narrows_jobs_and_storage(client):
    target = _project(client, "Target")
    other = _project(client, "Other")
    _asset(client, target["id"], "A", size_bytes=50)
    _asset(client, other["id"], "B", size_bytes=5000)
    _job(client, target["id"], status="queued")
    _job(client, other["id"], status="failed")
    _job(client, other["id"], status="running")

    scoped = _health(client, project_id=target["id"])
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["jobs"] == {
        "total": 1,
        "queued": 1,
        "running": 0,
        "failed": 0,
        "active": 1,
    }
    assert body["storage"]["used_bytes"] == 50
    assert body["storage"]["object_count"] == 1
    assert "failed_jobs_present" not in body["issues"]
    # Provider fleet and extension trust stay workspace-wide.
    assert body["providers"] == _provider_counts(client)
    assert body["extensions"]["installed"] == 0

    whole = _health(client).json()
    assert whole["jobs"]["total"] == 3
    assert whole["jobs"]["failed"] == 1
    assert whole["storage"]["used_bytes"] == 5050
    assert "failed_jobs_present" in whole["issues"]


def test_workspace_health_unknown_and_malformed_project(client):
    missing = _health(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]

    malformed = _health(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]


def test_workspace_health_over_quota_blocks_readiness(client):
    project = _project(client, "Huge")
    # Default quota is 10 GiB; a larger live asset pushes usage over it.
    _asset(client, project["id"], "Huge", size_bytes=11 * 1024**3)

    body = _health(client).json()
    assert body["storage"]["over_quota"] is True
    assert body["storage"]["utilization"] > 1.0
    assert "storage_over_quota" in body["issues"]
    assert body["ready"] is False

    # Deleting the asset restores readiness (derived live, no cached state).
    from app.storage.base import Collections

    for doc in client.app.state.store.all(Collections.ASSETS):
        client.app.state.store.delete(Collections.ASSETS, str(doc["id"]))
    after = _health(client).json()
    assert after["storage"]["over_quota"] is False
    assert after["ready"] is True


def test_workspace_health_no_available_provider_blocks_readiness(client):
    from app.storage.base import Collections

    for doc in client.app.state.store.all(Collections.PROVIDERS):
        client.app.state.store.delete(Collections.PROVIDERS, str(doc["id"]))

    body = _health(client).json()
    assert body["providers"]["total"] == 0
    assert body["providers"]["available"] == 0
    assert "no_available_provider" in body["issues"]
    assert body["ready"] is False


def test_workspace_health_derived_live_from_store(client):
    _clear(client)
    first = _health(client).json()
    assert first["jobs"]["total"] == 0
    assert first["ready"] is False

    project = _project(client, "Live")
    _job(client, project["id"], status="queued")
    second = _health(client).json()
    assert second["jobs"]["total"] == 1
    assert second["jobs"]["active"] == 1
    assert second["providers"]["available"] == 0  # store was cleared

    _asset(client, project["id"], "Live", size_bytes=42)
    third = _health(client).json()
    assert third["storage"]["used_bytes"] == 42
    assert third["storage"]["object_count"] == 1

    client.app.state.store.clear()
    empty = _health(client).json()
    assert empty["jobs"]["total"] == 0
    assert empty["storage"]["used_bytes"] == 0


def test_workspace_health_literal_route_resolves(client):
    response = _health(client)
    assert response.status_code == 200
    assert set(response.json()) == _KEYS
