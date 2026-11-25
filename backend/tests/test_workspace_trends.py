"""Authoritative workspace trend-directory endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import date, timedelta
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
_KEYS = {"trends", "total_recent", "total_prior", "trending_up", "generated_at"}
_ENTRY_KEYS = {"domain", "recent_count", "prior_count", "trend", "change_percent"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/trends", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Trend Directory Project", now=None):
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


def _canonical_window_counts(client, route, window=30, **params):
    """Sum a canonical calendar's active days into recent/prior windows."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    recent_start = anchor - timedelta(days=window - 1)
    prior_start = anchor - timedelta(days=2 * window - 1)
    prior_end = anchor - timedelta(days=window)
    recent = prior = 0
    for day in response.json()["days"]:
        day_date = date.fromisoformat(day["date"])
        if recent_start <= day_date <= anchor:
            recent += day["count"]
        elif prior_start <= day_date <= prior_end:
            prior += day["count"]
    return recent, prior


def test_workspace_trends_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["trends"]] == list(_DOMAINS)
    for entry in body["trends"]:
        assert set(entry) == _ENTRY_KEYS
        assert entry["recent_count"] == 0
        assert entry["prior_count"] == 0
        assert entry["trend"] == "inactive"
        assert entry["change_percent"] == 0.0
    assert body["total_recent"] == 0
    assert body["total_prior"] == 0
    assert body["trending_up"] == 0
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_trends_aggregates_canonical_calendars(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=now)
    _asset(client, project.id, now=now - timedelta(days=40))
    _job(client, project.id, now=now)
    _comment(client, project.id, now=now)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["trends"]}
    assert [entry["domain"] for entry in body["trends"]] == list(_DOMAINS)

    for domain, route in (("asset", "assets"), ("job", "jobs"), ("comment", "comments")):
        assert (entries[domain]["recent_count"], entries[domain]["prior_count"]) == (
            _canonical_window_counts(client, route)
        )
    assert (entries["asset"]["recent_count"], entries["asset"]["prior_count"]) == (2, 1)
    assert entries["asset"]["trend"] == "up"
    assert entries["asset"]["change_percent"] == 100.0
    assert entries["timeline"]["recent_count"] >= 1

    assert body["total_recent"] == sum(e["recent_count"] for e in body["trends"])
    assert body["total_prior"] == sum(e["prior_count"] for e in body["trends"])
    assert body["trending_up"] == sum(
        1 for e in body["trends"] if e["trend"] == "up"
    )
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_trends_direction_labels(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # asset: recent only -> new; job: prior only -> down; comment: equal -> flat.
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=40))
    _comment(client, project.id, now=now)
    _comment(client, project.id, now=now - timedelta(days=40))

    entries = {
        entry["domain"]: entry for entry in _board(client).json()["trends"]
    }
    assert (entries["asset"]["trend"], entries["asset"]["change_percent"]) == ("new", 0.0)
    assert (entries["job"]["trend"], entries["job"]["change_percent"]) == ("down", -100.0)
    assert (entries["comment"]["trend"], entries["comment"]["change_percent"]) == (
        "flat",
        0.0,
    )
    assert entries["version"]["trend"] == "inactive"


def test_workspace_trends_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    asset_counts = _canonical_window_counts(client, "assets")
    assert body["total_recent"] == asset_counts[0] == 1
    assert body["total_prior"] == asset_counts[1] == 0
    assert [
        (e["domain"], e["recent_count"], e["prior_count"]) for e in body["trends"]
    ] == [
        (domain, *asset_counts) if domain == "asset" else (domain, 0, 0)
        for domain in _DOMAINS
    ]
    assert body["trending_up"] == 0
    assert response.headers["X-Request-ID"]


def test_workspace_trends_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=40))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    entries = {entry["domain"]: entry for entry in scoped.json()["trends"]}
    assert (entries["asset"]["recent_count"], entries["asset"]["prior_count"]) == (
        _canonical_window_counts(client, "assets", project_id=p1.id)
    )
    assert entries["asset"]["recent_count"] == 1
    assert entries["asset"]["prior_count"] == 0
    for domain in _GLOBAL:
        assert entries[domain]["recent_count"] == 0
        assert entries[domain]["prior_count"] == 0
        assert entries[domain]["trend"] == "inactive"
    assert scoped.json()["total_recent"] == sum(
        e["recent_count"] for e in scoped.json()["trends"]
    )

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_trends_window_narrows_comparison(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now - timedelta(days=6))  # recent for window=7 and 30
    _asset(client, project.id, now=now - timedelta(days=10))  # prior for 7, recent for 30
    _asset(client, project.id, now=now - timedelta(days=40))  # prior for 30 only

    wide = {
        e["domain"]: e for e in _board(client, window=30).json()["trends"]
    }["asset"]
    narrow = {
        e["domain"]: e for e in _board(client, window=7).json()["trends"]
    }["asset"]
    assert (wide["recent_count"], wide["prior_count"]) == (2, 1)
    assert (narrow["recent_count"], narrow["prior_count"]) == (1, 1)


def test_workspace_trends_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
        {"window": 0},
        {"window": 91},
        {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_trends_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=40))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
