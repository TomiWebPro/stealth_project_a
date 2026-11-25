"""Authoritative workspace domain-directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_DOMAINS = (
    "activity",
    "asset",
    "collaboration",
    "comment",
    "conversation",
    "event",
    "extension",
    "job",
    "lineage",
    "membership",
    "message",
    "orchestration",
    "organization",
    "pipeline",
    "project",
    "publish",
    "retry",
    "search",
    "tag",
    "timeline",
    "upload",
    "user",
    "version",
)
_KEYS = {
    "domains",
    "total_domains",
    "total_records",
    "total_active_days",
    "generated_at",
}
_ENTRY_KEYS = {"domain", "records", "active_days"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/domains", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Directory Project", now=None):
    from app.schemas.auth import Project
    from app.storage.base import Collections

    now = now or utcnow()
    project = Project(
        id=uuid4(),
        org_id=uuid4(),
        name=name,
        description="A seeded project",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.PROJECTS, project.id, project)
    return project


def _asset(client, project_id, *, now=None, name="Character sheet"):
    from app.schemas.asset import Asset, StorageRef
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name=name,
        status="ready",
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset)
    return asset


def _job(client, project_id, *, now=None, status="succeeded"):
    from app.schemas.operation import Job
    from app.storage.base import Collections

    now = now or utcnow()
    job = Job(
        id=uuid4(),
        project_id=project_id,
        operation_id="text-to-image",
        schema_version="1.0.0",
        status=status,
        created_by=uuid4(),
        created_at=now,
    )
    _put(client, Collections.JOBS, job.id, job)
    return job


def _comment(client, project_id, *, now=None, body="Looks good"):
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    now = now or utcnow()
    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        author_id=uuid4(),
        body=body,
        created_at=now,
    )
    _put(client, Collections.COMMENTS, comment.id, comment)
    return comment


def _canonical_total(client, route, field, **params):
    response = client.get(f"{PREFIX}/{route}", params=params)
    assert response.status_code == 200, response.text
    return response.json()[field]


def _calendar_days(client, route, **params):
    response = client.get(f"{PREFIX}/{route}/calendar", params=params)
    assert response.status_code == 200, response.text
    return response.json()["total"]


def test_workspace_domains_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["total_domains"] == len(_DOMAINS)
    assert body["total_records"] == 0
    assert body["total_active_days"] == 0
    assert [entry["domain"] for entry in body["domains"]] == list(_DOMAINS)
    for entry in body["domains"]:
        assert set(entry) == _ENTRY_KEYS
        assert entry["records"] == 0
        assert entry["active_days"] == 0
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_domains_aggregates_canonical_derivations(client):
    _clear(client)
    project = _project(client)
    day2 = utcnow()
    day1 = day2 - timedelta(days=1)
    _asset(client, project.id, now=day1)
    _asset(client, project.id, now=day2)
    _job(client, project.id, now=day1)
    _comment(client, project.id, now=day1)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    entries = {entry["domain"]: entry for entry in body["domains"]}
    assert [e["domain"] for e in body["domains"]] == list(_DOMAINS)

    # Each bucket agrees with the matching canonical stats + calendar endpoints.
    assert entries["asset"]["records"] == _canonical_total(client, "assets/stats", "total") == 2
    assert entries["job"]["records"] == _canonical_total(client, "jobs/stats", "total") == 1
    assert (
        entries["comment"]["records"]
        == _canonical_total(client, "comments/stats", "total_comments")
        == 1
    )
    assert entries["asset"]["active_days"] == _calendar_days(client, "assets") == 2
    assert entries["job"]["active_days"] == _calendar_days(client, "jobs") == 1
    assert entries["comment"]["active_days"] == _calendar_days(client, "comments") == 1

    assert body["total_domains"] == len(_DOMAINS)
    assert body["total_records"] == sum(e["records"] for e in body["domains"])
    assert body["total_active_days"] == sum(e["active_days"] for e in body["domains"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_domains_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total_domains"] == 1
    assert body["total_records"] == _canonical_total(client, "assets/stats", "total") == 1
    assert body["total_active_days"] == _calendar_days(client, "assets") == 1
    assert [(e["domain"], e["records"], e["active_days"]) for e in body["domains"]] == [
        (domain, 1 if domain == "asset" else 0, 1 if domain == "asset" else 0)
        for domain in _DOMAINS
    ]
    assert response.headers["X-Request-ID"]


def test_workspace_domains_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p2.id, now=now)

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    entries = {e["domain"]: e for e in scoped.json()["domains"]}
    assert entries["asset"]["records"] == _canonical_total(
        client, "assets/stats", "total", project_id=p1.id
    ) == 1
    assert entries["asset"]["active_days"] == _calendar_days(
        client, "assets", project_id=p1.id
    ) == 1
    # Org/global domains have no project axis and are skipped under a scope.
    for domain in ("organization", "user", "project", "membership", "extension"):
        assert entries[domain]["records"] == 0
        assert entries[domain]["active_days"] == 0
    assert scoped.json()["total_domains"] == len(_DOMAINS) - 5
    assert scoped.json()["total_records"] == sum(
        e["records"] for e in scoped.json()["domains"]
    )
    assert scoped.json()["total_active_days"] == sum(
        e["active_days"] for e in scoped.json()["domains"]
    )

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_domains_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_domains_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
