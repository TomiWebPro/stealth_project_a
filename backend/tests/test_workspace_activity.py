"""Authoritative workspace activity-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KINDS = ("asset", "publish", "job", "comment")
_KEYS = {"activities", "total", "by_kind", "generated_at"}
_ROW_KEYS = {
    "id",
    "kind",
    "project_id",
    "project_name",
    "actor_id",
    "label",
    "detail",
    "timestamp",
    "tone",
    "counts",
}
_COUNT_KEYS = {"total_events", "total_participants", "workspace_events", "by_kind"}


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/activity", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _asset(client, project_id, name, **extra):
    payload = {
        "project_id": project_id,
        "type": "image",
        "name": name,
        "storage": {
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 16,
            "content_type": "image/png",
        },
        **extra,
    }
    created = client.post(f"{PREFIX}/assets/register", json=payload)
    assert created.status_code == 201, created.text
    return created.json()


def _job(client, project_id):
    created = client.post(
        f"{PREFIX}/jobs",
        json={
            "operation_id": "text-to-image",
            "schema_version": "1.0.0",
            "project_id": project_id,
        },
    )
    assert created.status_code == 201, created.text
    return created.json()


def _comment(client, project_id, body="Looks good"):
    created = client.post(
        f"{PREFIX}/comments", json={"project_id": project_id, "body": body}
    )
    assert created.status_code == 201, created.text
    return created.json()


def _populate(client):
    """Create one asset, one publish receipt, one job and one comment in a project."""
    alpha = _project(client, "Alpha")
    frame = _asset(
        client, alpha["id"], "Frame", provenance={"operation_id": "frame-generation"}
    )
    published = _asset(client, alpha["id"], "Deliverable")
    publisher = str(uuid4())
    patched = client.patch(
        f"{PREFIX}/assets/{published['id']}",
        json={
            "metadata": {
                "publish_receipt": {"comment": "v1 sign-off", "publisher": publisher}
            }
        },
    )
    assert patched.status_code == 200, patched.text
    job = _job(client, alpha["id"])
    comment = _comment(client, alpha["id"])
    return alpha, frame, published, job, comment


def test_workspace_activity_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["activities"] == []
    assert body["total"] == 0
    assert [bucket["kind"] for bucket in body["by_kind"]] == list(_KINDS)
    assert all(bucket["count"] == 0 for bucket in body["by_kind"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_activity_rows_agree_with_single_event_overview(client):
    _clear(client)
    _populate(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 5
    assert len(body["activities"]) == 5
    for row in body["activities"]:
        assert set(row) == _ROW_KEYS
        assert set(row["counts"]) == _COUNT_KEYS
        overview = client.get(
            f"{PREFIX}/activity/{row['id']}/overview", params={"recent_limit": 1}
        ).json()
        for key in _ROW_KEYS:
            assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_activity_newest_first_with_unique_rows(client):
    _clear(client)
    _populate(client)

    body = _board(client).json()
    timestamps = [row["timestamp"] for row in body["activities"]]
    assert timestamps == sorted(timestamps, reverse=True)
    assert len({row["id"] for row in body["activities"]}) == body["total"] == 5


def test_workspace_activity_by_kind_agrees_with_stats(client):
    _clear(client)
    _populate(client)

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/activity/stats").json()
    assert body["total"] == stats["total_events"] == 5
    assert body["by_kind"] == stats["by_kind"]
    assert {bucket["kind"]: bucket["count"] for bucket in body["by_kind"]} == {
        "asset": 2,
        "publish": 1,
        "job": 1,
        "comment": 1,
    }
    assert sum(bucket["count"] for bucket in body["by_kind"]) == body["total"]


def test_workspace_activity_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    alpha_asset = _asset(client, alpha["id"], "AlphaFrame")
    _asset(client, beta["id"], "BetaFrame")

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [(row["id"], row["project_name"]) for row in body["activities"]] == [
        (f"asset-{alpha_asset['id']}", "Alpha")
    ]

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_activity_kind_filter_narrows_scope(client):
    _clear(client)
    _populate(client)

    response = _board(client, kind="comment")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert [row["kind"] for row in body["activities"]] == ["comment"]
    assert {bucket["kind"]: bucket["count"] for bucket in body["by_kind"]} == {
        "asset": 0,
        "publish": 0,
        "job": 0,
        "comment": 1,
    }
    assert sum(bucket["count"] for bucket in body["by_kind"]) == body["total"]


def test_workspace_activity_limit_bounds_page_only(client):
    _clear(client)
    _populate(client)

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["activities"]) == 2
    assert body["total"] == 5
    assert sum(bucket["count"] for bucket in body["by_kind"]) == 5


def test_workspace_activity_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in (
        {"kind": "not-a-kind"},
        {"project_id": "not-a-uuid"},
        {"limit": "many"},
    ):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
