"""Authoritative unified workspace timeline endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from .conftest import PREFIX

_KINDS = ["project", "asset", "job", "conversation", "message", "comment", "upload"]
_KEYS = {"items", "total", "by_kind", "generated_at"}


def _timeline(client, **params):
    return client.get(f"{PREFIX}/timeline", params=params)


def _clear(client):
    client.app.state.store.clear()


def _put(client, collection, doc_id, document):
    client.app.state.store.put(collection, str(doc_id), document)


def _seed_project(client, project_id, *, name="Project", now=None):
    from app.schemas.auth import Project
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    project = Project(
        id=project_id,
        org_id=uuid4(),
        name=name,
        description="A seeded project",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.PROJECTS, project.id, project.model_dump(mode="json"))
    return project


def _seed_asset(client, project_id, *, now=None, status="ready"):
    from app.schemas.asset import Asset, StorageRef
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    asset = Asset(
        id=uuid4(),
        project_id=project_id,
        type="image",
        name="Character sheet",
        status=status,
        creator_id=uuid4(),
        storage=StorageRef(key="k", size_bytes=10, content_type="image/png"),
        created_at=now,
        updated_at=now,
    )
    _put(client, Collections.ASSETS, asset.id, asset.model_dump(mode="json"))
    return asset


def _seed_job(client, project_id, *, now=None, status="succeeded"):
    from app.schemas.common import utcnow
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
    _put(client, Collections.JOBS, job.id, job.model_dump(mode="json"))
    return job


def _seed_conversation(client, project_id, *, now=None):
    from app.schemas.common import utcnow
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    now = now or utcnow()
    conversation = Conversation(
        id=uuid4(),
        project_id=project_id,
        title="Design chat",
        created_by=uuid4(),
        created_at=now,
        updated_at=now,
        message_count=2,
    )
    _put(client, Collections.CONVERSATIONS, conversation.id, conversation.model_dump(mode="json"))
    return conversation


def _seed_message(client, conversation_id, *, now=None, project_id=None, orphan=False):
    from app.schemas.common import utcnow
    from app.schemas.conversation import Message
    from app.storage.base import Collections

    now = now or utcnow()
    message = Message(
        id=uuid4(),
        conversation_id=uuid4() if orphan else conversation_id,
        role="user",
        content="  Make   it   pop  ",
        created_at=now,
    )
    _put(client, Collections.MESSAGES, message.id, message.model_dump(mode="json"))
    return message


def _seed_comment(client, project_id, *, now=None):
    from app.schemas.common import utcnow
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    now = now or utcnow()
    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        author_id=uuid4(),
        body="Looks good",
        created_at=now,
    )
    _put(client, Collections.COMMENTS, comment.id, comment.model_dump(mode="json"))
    return comment


def _seed_upload(client, project_id, *, now=None):
    from app.repositories.uploads import UploadRecord
    from app.schemas.common import utcnow
    from app.storage.base import Collections

    now = now or utcnow()
    record = UploadRecord(
        upload_id=uuid4(),
        project_id=project_id,
        filename="ref.png",
        content_type="image/png",
        declared_size=10,
        status="complete",
        created_at=now,
        expires_at=now + timedelta(minutes=15),
    )
    _put(client, Collections.UPLOADS, record.upload_id, record.model_dump(mode="json"))
    return record


def _seed_everything(client, *, project_id=None, now=None):
    from app.schemas.common import utcnow

    now = now or utcnow()
    project_id = project_id or uuid4()
    _seed_project(client, project_id, now=now)
    _seed_asset(client, project_id, now=now - timedelta(hours=1))
    _seed_job(client, project_id, now=now - timedelta(hours=2))
    conversation = _seed_conversation(client, project_id, now=now - timedelta(hours=3))
    _seed_message(client, conversation.id, now=now - timedelta(hours=4))
    _seed_comment(client, project_id, now=now - timedelta(hours=5))
    _seed_upload(client, project_id, now=now - timedelta(hours=6))
    return project_id


def _zero_by_kind(body):
    return {row["kind"]: row["count"] for row in body["by_kind"]}


def test_timeline_empty_store_is_zero_filled(client):
    _clear(client)

    response = _timeline(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["items"] == []
    assert body["total"] == 0
    assert [row["kind"] for row in body["by_kind"]] == _KINDS
    assert all(row["count"] == 0 for row in body["by_kind"])
    assert body["generated_at"]


def test_timeline_merges_all_kinds_newest_first(client):
    _clear(client)
    project_id = _seed_everything(client)

    response = _timeline(client)
    assert response.status_code == 200
    body = response.json()
    assert set(body) == _KEYS
    assert body["total"] == 7
    assert len(body["items"]) == 7

    # Canonical zero-filled order; all seven buckets present and partition total.
    assert [row["kind"] for row in body["by_kind"]] == _KINDS
    counts = _zero_by_kind(body)
    assert counts == {kind: 1 for kind in _KINDS}
    assert sum(counts.values()) == body["total"]

    # Newest-first: the project (newest seed) comes first, upload (oldest) last.
    ordered = [item["kind"] for item in body["items"]]
    assert ordered == ["project", "asset", "job", "conversation", "message", "comment", "upload"]
    recency = [item["occurred_at"] for item in body["items"]]
    assert recency == sorted(recency, reverse=True)

    # Every entry carries the contract shape and the seeded project attribution.
    for item in body["items"]:
        assert set(item) == {"kind", "id", "project_id", "occurred_at", "label", "detail", "tone"}
        assert item["project_id"] == str(project_id)
        assert item["id"]
        assert item["label"]
        assert item["tone"] in {"neutral", "success", "warning", "danger", "info", "accent"}

    tones = {item["kind"]: item["tone"] for item in body["items"]}
    assert tones["job"] == "success"       # seeded succeeded
    assert tones["asset"] == "success"     # seeded ready
    assert tones["upload"] == "success"    # seeded complete
    # Message preview is whitespace-normalised, like /messages/feed.
    message = next(item for item in body["items"] if item["kind"] == "message")
    assert message["detail"] == "Make it pop"


def test_timeline_kind_filter_zero_fills_other_buckets(client):
    _clear(client)
    _seed_everything(client)

    response = _timeline(client, kind="asset")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert [item["kind"] for item in body["items"]] == ["asset"]
    counts = _zero_by_kind(body)
    assert counts["asset"] == 1
    assert all(counts[k] == 0 for k in _KINDS if k != "asset")


def test_timeline_project_scope_and_unknown_project(client):
    _clear(client)
    target = _seed_everything(client)
    other = _seed_everything(client)

    scoped = _timeline(client, project_id=target)
    assert scoped.status_code == 200
    body = scoped.json()
    assert body["total"] == 7
    assert all(item["project_id"] == str(target) for item in body["items"])

    # Unknown but well-formed project uses the shared 404 envelope.
    missing = _timeline(client, project_id=uuid4())
    assert missing.status_code == 404
    error = missing.json()["error"]
    assert error["code"] == "project_not_found"
    assert error["request_id"] == missing.headers["X-Request-ID"]

    unscoped = _timeline(client).json()
    assert unscoped["total"] == 14  # both projects
    assert str(target) != str(other)


def test_timeline_limit_bounds_page_but_not_counts(client):
    _clear(client)
    _seed_everything(client)

    body = _timeline(client, limit=1).json()
    assert body["total"] == 7
    assert len(body["items"]) == 1
    assert sum(row["count"] for row in body["by_kind"]) == 7


def test_timeline_rejects_invalid_filters(client):
    _clear(client)

    for params in (
        {"kind": "not-a-kind"},
        {"limit": 0},
        {"limit": 101},
        {"project_id": "not-a-uuid"},
    ):
        response = _timeline(client, **params)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_timeline_excludes_deleted_assets_and_orphan_messages(client):
    _clear(client)
    project_id = _seed_everything(client)
    _seed_asset(client, project_id, status="deleted")
    conversation = _seed_conversation(client, project_id)
    _seed_message(client, conversation.id, orphan=True)

    body = _timeline(client).json()
    # 7 from the base seed + 1 extra conversation; the deleted asset and the
    # orphan message are both skipped.
    assert body["total"] == 8
    counts = _zero_by_kind(body)
    assert counts["asset"] == 1      # deleted asset excluded
    assert counts["message"] == 1    # orphan message excluded
    assert counts["conversation"] == 2


def test_timeline_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    assert _timeline(client).json()["total"] == 0

    project_id = _seed_project(client, uuid4()).id
    assert _timeline(client).json()["total"] == 1
    asset = _seed_asset(client, project_id)
    assert _timeline(client).json()["total"] == 2

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    assert _timeline(client).json()["total"] == 1

    client.app.state.store.delete(Collections.PROJECTS, str(project_id))
    assert _timeline(client).json()["total"] == 0
