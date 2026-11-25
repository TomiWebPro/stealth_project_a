"""Authoritative workspace collaboration-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_STATES = ("online", "away", "offline")
_SIGNALS = ("presence", "comment")
_KEYS = {"signals", "total", "by_state", "generated_at"}
_ROW_KEYS = {
    "signal_id",
    "signal",
    "project_id",
    "project_name",
    "actor_id",
    "state",
    "body",
    "asset_id",
    "occurred_at",
    "counts",
}
_COUNT_KEYS = {
    "project_signals",
    "project_presence",
    "project_comments",
    "project_participants",
    "workspace_signals",
    "by_state",
}
_STATE_KEYS = {"state", "count"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/collaboration", params=params)


def _feed(client, **params):
    return client.get(f"{PREFIX}/collaboration/feed", params=params)


def _stats(client, **params):
    return client.get(f"{PREFIX}/collaboration/stats", params=params)


def _overview(client, signal, project_id, signal_id):
    key = f"{signal}:{project_id}:{signal_id}"
    return client.get(f"{PREFIX}/collaboration/{key}/overview")


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Workspace Collaboration Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _put(client, collection, key, model):
    client.app.state.store.put(collection, key, model.model_dump(mode="json"))
    return model


def _comment(client, project_id, *, body="A comment", asset_id=None, created_at=None):
    from app.schemas.orchestration import Comment
    from app.storage.base import Collections

    comment = Comment(
        id=uuid4(),
        project_id=project_id,
        asset_id=asset_id,
        author_id=uuid4(),
        body=body,
        created_at=created_at or utcnow(),
    )
    return _put(client, Collections.COMMENTS, str(comment.id), comment)


def _presence(client, project_id, *, user_id=None, state="online", last_seen_at=None):
    from app.schemas.orchestration import Presence
    from app.storage.base import Collections

    user_id = user_id or uuid4()
    presence = Presence(
        user_id=user_id,
        project_id=project_id,
        state=state,
        last_seen_at=last_seen_at or utcnow(),
    )
    return _put(client, Collections.PRESENCE, f"{project_id}:{user_id}", presence)


def _row(body, signal, signal_id):
    return next(
        row
        for row in body["signals"]
        if row["signal"] == signal and row["signal_id"] == str(signal_id)
    )


def test_workspace_collaboration_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["signals"] == []
    assert body["total"] == 0
    assert [(bucket["state"], bucket["count"]) for bucket in body["by_state"]] == [
        (state, 0) for state in _STATES
    ]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_collaboration_shape_total_and_breakdowns_agree(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]
    _presence(client, p1, state="online")
    _presence(client, p2, state="away")
    _comment(client, p1)
    _comment(client, p2)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    feed = _feed(client, limit=200).json()
    stats = _stats(client).json()

    assert set(body) == _KEYS
    assert body["total"] == feed["total"] == 4
    assert body["total"] == stats["total_presence"] + stats["total_comments"]
    assert len(body["signals"]) == min(body["total"], 20)
    for row in body["signals"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
    for bucket in body["by_state"]:
        assert set(bucket) == _STATE_KEYS
    assert body["by_state"] == stats["by_state"]
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_collaboration_rows_agree_with_single_signal_overview(client):
    _clear(client)
    project = _project(client, "Alpha")
    presence = _presence(client, project["id"], state="away")
    comment = _comment(client, project["id"], body="Hello board")

    body = _board(client, signal="comment").json()
    row = _row(body, "comment", comment.id)
    overview = _overview(client, "comment", project["id"], comment.id).json()
    assert overview["body"] == "Hello board"
    for key in (
        "signal_id",
        "signal",
        "project_id",
        "project_name",
        "actor_id",
        "state",
        "body",
        "asset_id",
        "occurred_at",
        "counts",
    ):
        assert row[key] == overview[key], key

    body = _board(client, signal="presence").json()
    row = _row(body, "presence", presence.user_id)
    overview = _overview(client, "presence", project["id"], presence.user_id).json()
    assert row["counts"] == overview["counts"]


def test_workspace_collaboration_deterministic_newest_first_with_unique_rows(client):
    _clear(client)
    project = _project(client)
    base = utcnow()
    presences = [
        _presence(
            client,
            project["id"],
            user_id=uuid4(),
            last_seen_at=base + timedelta(seconds=2 * i),
        )
        for i in range(3)
    ]
    comments = [
        _comment(client, project["id"], created_at=base + timedelta(seconds=2 * i + 1))
        for i in range(3)
    ]

    body = _board(client).json()
    order = [
        (row["occurred_at"], row["signal_id"], row["signal"], row["project_id"])
        for row in body["signals"]
    ]
    assert order == sorted(order, reverse=True)
    ids = [(row["signal"], row["signal_id"]) for row in body["signals"]]
    assert len(ids) == len(set(ids)) == body["total"] == 6
    assert all(row["project_name"] == project["name"] for row in body["signals"])
    # Every minted signal is present exactly once.
    assert {str(p.user_id) for p in presences} <= {i for s, i in ids if s == "presence"}
    assert {str(c.id) for c in comments} <= {i for s, i in ids if s == "comment"}


def test_workspace_collaboration_project_scope_narrows_rows_total_and_breakdowns(client):
    _clear(client)
    p1 = _project(client, "Alpha")["id"]
    p2 = _project(client, "Beta")["id"]
    _presence(client, p1, state="online")
    _presence(client, p2, state="away")
    _comment(client, p2)

    full = _board(client).json()
    scoped = _board(client, project_id=str(p2)).json()
    feed = _feed(client, project_id=str(p2), limit=200).json()
    stats = _stats(client, project_id=str(p2)).json()

    assert full["total"] == 3
    assert scoped["total"] == feed["total"] == 2
    assert {(row["signal"], row["signal_id"]) for row in scoped["signals"]} == {
        (item["signal"], item["signal_id"]) for item in feed["items"]
    }
    assert all(row["project_id"] == str(p2) for row in scoped["signals"])
    assert scoped["by_state"] == stats["by_state"]
    assert [b["count"] for b in scoped["by_state"]] == [0, 1, 0]


def test_workspace_collaboration_signal_narrows_rows_and_total_only(client):
    _clear(client)
    project = _project(client)["id"]
    _presence(client, project, state="online")
    _presence(client, project, state="offline")
    _comment(client, project)

    full = _board(client).json()
    presences = _board(client, signal="presence").json()
    stats = _stats(client, project_id=str(project)).json()

    assert full["total"] == 3
    assert presences["total"] == 2
    assert all(row["signal"] == "presence" for row in presences["signals"])
    assert [row["signal_id"] for row in presences["signals"]] == [
        row["signal_id"] for row in full["signals"] if row["signal"] == "presence"
    ]
    # by_kind analogue: by_state still describes the whole project scope.
    assert presences["by_state"] == full["by_state"] == stats["by_state"]


def test_workspace_collaboration_unknown_project_uses_shared_404(client):
    _clear(client)
    project = _project(client)
    _presence(client, project["id"])

    response = _board(client, project_id=str(uuid4()))
    assert response.status_code == 404, response.text
    assert set(response.json()) == {"error"}
    error = response.json()["error"]
    assert error["code"]
    assert error["message"]
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_workspace_collaboration_limit_bounds_page_only(client):
    _clear(client)
    project = _project(client)
    for i in range(3):
        _comment(client, project["id"], body=f"C{i}")

    full = _board(client).json()
    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    page = _board(client, limit=2).json()
    assert page["total"] == full["total"]
    assert len(page["signals"]) == 2
    assert page["signals"] == full["signals"][:2]
    assert page["by_state"] == full["by_state"]


def test_workspace_collaboration_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)

    body = _board(client).json()
    assert body["total"] == 0  # creating a project emits no collaboration signal

    comment = _comment(client, project["id"], body="Fresh")
    body = _board(client).json()
    assert body["total"] == 1
    assert _row(body, "comment", comment.id)["body"] == "Fresh"

    presence = _presence(client, project["id"], state="online")
    body = _board(client).json()
    assert body["total"] == 2
    assert _row(body, "presence", presence.user_id)["state"] == "online"

    client.app.state.store.delete(
        "comments", str(comment.id)
    )
    body = _board(client).json()
    assert body["total"] == 1
    assert [row["signal"] for row in body["signals"]] == ["presence"]


def test_workspace_collaboration_invalid_inputs_use_shared_422(client):
    _clear(client)
    for params in (
        {"limit": "many"},
        {"project_id": "not-a-uuid"},
        {"signal": "not-a-signal"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422, response.text
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]
