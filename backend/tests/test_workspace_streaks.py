"""Authoritative workspace streak-directory endpoint tests (success + failure paths)."""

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
_KEYS = {"streaks", "active_domains", "longest_streak", "generated_at"}
_ENTRY_KEYS = {"domain", "current_streak", "longest_streak", "active_days", "tone"}
_GLOBAL = ("extension", "membership", "organization", "project", "user")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/streaks", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document.model_dump(mode="json"))


def _project(client, name="Streak Directory Project", now=None):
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


def _canonical_active_dates(client, route, window, **params):
    """Read a canonical calendar and return its active ISO dates in the window."""
    response = client.get(f"{PREFIX}/{route}/calendar", params={**params, "limit": 365})
    assert response.status_code == 200, response.text
    anchor = utcnow().date()
    start = anchor - timedelta(days=window - 1)
    return {
        date.fromisoformat(day["date"])
        for day in response.json()["days"]
        if day["count"] > 0 and start <= date.fromisoformat(day["date"]) <= anchor
    }


def _metrics(dates):
    anchor = utcnow().date()
    ordered = sorted(dates)
    current = 0
    cursor = anchor
    while cursor in dates:
        current += 1
        cursor -= timedelta(days=1)
    longest = run = 0
    previous = None
    for day in ordered:
        run = run + 1 if previous is not None and day == previous + timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day
    return current, longest, len(ordered)


def test_workspace_streaks_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert [entry["domain"] for entry in body["streaks"]] == list(_DOMAINS)
    for entry in body["streaks"]:
        assert set(entry) == _ENTRY_KEYS
        assert entry["current_streak"] == 0
        assert entry["longest_streak"] == 0
        assert entry["active_days"] == 0
        assert entry["tone"] == "inactive"
    assert body["active_domains"] == 0
    assert body["longest_streak"] == 0
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_streaks_derives_streaks_from_canonical_calendars(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # Seven consecutive active days, then a separate two-day run and a stray day.
    for days_ago in range(7):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
    for days_ago in (10, 11):
        _asset(client, project.id, now=now - timedelta(days=days_ago))
    _asset(client, project.id, now=now - timedelta(days=40))
    _job(client, project.id, now=now)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    entries = {entry["domain"]: entry for entry in body["streaks"]}
    assert [entry["domain"] for entry in body["streaks"]] == list(_DOMAINS)

    asset = entries["asset"]
    assert (asset["current_streak"], asset["longest_streak"], asset["active_days"]) == _metrics(
        _canonical_active_dates(client, "assets", 90)
    )
    assert (asset["current_streak"], asset["longest_streak"], asset["active_days"]) == (7, 7, 10)
    assert asset["tone"] == "strong"
    assert (entries["job"]["current_streak"], entries["job"]["active_days"]) == (1, 1)

    assert body["active_domains"] == sum(
        1 for entry in body["streaks"] if entry["active_days"] > 0
    )
    assert body["longest_streak"] == max(
        entry["longest_streak"] for entry in body["streaks"]
    )
    assert response.headers["X-Request-ID"]


def test_workspace_streaks_tone_labels(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # job: one active day -> emerging; comment: three -> consistent;
    # asset: seven -> strong; version: none -> inactive.
    _job(client, project.id, now=now)
    for days_ago in range(3):
        _comment(client, project.id, now=now - timedelta(days=days_ago))
    for days_ago in range(7):
        _asset(client, project.id, now=now - timedelta(days=days_ago))

    entries = {entry["domain"]: entry for entry in _board(client).json()["streaks"]}
    assert entries["version"]["tone"] == "inactive"
    assert entries["job"]["tone"] == "emerging"
    assert entries["comment"]["tone"] == "consistent"
    assert entries["asset"]["tone"] == "strong"
    assert entries["job"]["current_streak"] == 1
    assert entries["comment"]["current_streak"] == 3
    assert entries["asset"]["current_streak"] == 7


def test_workspace_streaks_domain_filter_narrows_single_domain(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now)

    response = _board(client, domain="asset")
    assert response.status_code == 200, response.text
    body = response.json()
    expected = _metrics(_canonical_active_dates(client, "assets", 90))
    assert [
        (entry["domain"], entry["current_streak"], entry["longest_streak"], entry["active_days"])
        for entry in body["streaks"]
    ] == [(domain, *expected) if domain == "asset" else (domain, 0, 0, 0) for domain in _DOMAINS]
    assert body["active_domains"] == (1 if expected[2] > 0 else 0)
    assert body["longest_streak"] == expected[1]
    assert response.headers["X-Request-ID"]


def test_workspace_streaks_project_scope_and_unknown_project(client):
    _clear(client)
    p1 = _project(client, "One")
    p2 = _project(client, "Two")
    now = utcnow()
    _asset(client, p1.id, now=now)
    _asset(client, p1.id, now=now - timedelta(days=1))
    _asset(client, p2.id, now=now)
    _asset(client, p2.id, now=now - timedelta(days=1))
    _asset(client, p2.id, now=now - timedelta(days=2))

    scoped = _board(client, project_id=p1.id)
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    entries = {entry["domain"]: entry for entry in body["streaks"]}
    assert (
        entries["asset"]["current_streak"],
        entries["asset"]["longest_streak"],
        entries["asset"]["active_days"],
    ) == _metrics(_canonical_active_dates(client, "assets", 90, project_id=p1.id))
    assert entries["asset"]["current_streak"] == 2
    assert entries["asset"]["active_days"] == 2
    for domain in _GLOBAL:
        assert entries[domain]["current_streak"] == 0
        assert entries[domain]["active_days"] == 0
        assert entries[domain]["tone"] == "inactive"
    assert body["active_domains"] == sum(
        1 for entry in body["streaks"] if entry["active_days"] > 0
    )

    missing = _board(client, project_id=uuid4())
    assert missing.status_code == 404, missing.text
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_streaks_window_bounds_history(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    # A two-day run just outside a 7-day horizon, but inside 14 days.
    _asset(client, project.id, now=now - timedelta(days=8))
    _asset(client, project.id, now=now - timedelta(days=9))

    narrow = {e["domain"]: e for e in _board(client, window=7).json()["streaks"]}["asset"]
    wide = {e["domain"]: e for e in _board(client, window=14).json()["streaks"]}["asset"]
    assert (narrow["current_streak"], narrow["longest_streak"], narrow["active_days"]) == (0, 0, 0)
    assert (wide["current_streak"], wide["longest_streak"], wide["active_days"]) == (0, 2, 2)
    assert narrow["tone"] == "inactive"
    assert wide["tone"] == "inactive"


def test_workspace_streaks_validation_envelope(client):
    _clear(client)
    for params in (
        {"domain": "not-a-domain"},
        {"project_id": "not-a-uuid"},
        {"window": 0},
        {"window": 366},
        {"window": "abc"},
    ):
        invalid = _board(client, **params)
        assert invalid.status_code == 422, (params, invalid.text)
        assert invalid.json()["error"]["code"] == "validation_error"
        assert invalid.headers["X-Request-ID"]


def test_workspace_streaks_is_deterministic_across_calls(client):
    _clear(client)
    project = _project(client)
    now = utcnow()
    _asset(client, project.id, now=now)
    _job(client, project.id, now=now - timedelta(days=3))

    first = _board(client).json()
    second = _board(client).json()
    for body in (first, second):
        body.pop("generated_at")
    assert first == second
