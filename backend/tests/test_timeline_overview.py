"""Authoritative single timeline-entry overview endpoint tests (success + failure)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX
from .test_timeline import (
    _clear,
    _seed_asset,
    _seed_everything,
    _seed_project,
)

_KINDS = ["project", "asset", "job", "conversation", "message", "comment", "upload"]
_KEYS = {
    "entry_key",
    "kind",
    "entry_id",
    "project_id",
    "project_name",
    "occurred_at",
    "label",
    "detail",
    "tone",
    "counts",
    "recent_entries",
    "generated_at",
}
_COUNT_KEYS = {"project_entries", "project_kinds", "workspace_entries", "by_kind"}


def _overview(client, entry_key, **params):
    return client.get(f"{PREFIX}/timeline/{entry_key}/overview", params=params)


def test_timeline_overview_unknown_entry_uses_404(client):
    _clear(client)

    response = _overview(client, f"asset:{uuid4()}")
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "timeline_entry_not_found"
    assert error["request_id"] == response.headers["X-Request-ID"]


def test_timeline_overview_derives_identity_context_counts_and_siblings(client):
    _clear(client)
    project_id = _seed_everything(client)

    response = _overview(client, f"project:{project_id}")
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["entry_key"] == f"project:{project_id}"
    assert body["kind"] == "project"
    assert body["entry_id"] == str(project_id)
    assert body["project_id"] == str(project_id)
    assert body["project_name"] == "Project"
    assert body["occurred_at"]
    assert body["label"] == "Project"
    assert body["tone"] in {"neutral", "success", "warning", "danger", "info", "accent"}

    counts = body["counts"]
    assert set(counts) == _COUNT_KEYS
    assert counts["project_entries"] == 7
    assert counts["project_kinds"] == 7
    assert counts["workspace_entries"] == 7
    assert counts["by_kind"] == [{"kind": kind, "count": 1} for kind in _KINDS]
    assert sum(row["count"] for row in counts["by_kind"]) == counts["project_entries"]

    # The project entry is seeded newest, so it leads the newest-first sibling page.
    assert len(body["recent_entries"]) == 5
    assert body["recent_entries"][0]["kind"] == "project"
    assert set(body["recent_entries"][0]) == {
        "kind",
        "id",
        "project_id",
        "occurred_at",
        "label",
        "detail",
        "tone",
    }


def test_timeline_overview_agrees_with_feed_and_stats(client):
    _clear(client)
    project_id = _seed_everything(client)
    _seed_project(client, uuid4())  # a second project adds one workspace entry

    overview = _overview(client, f"project:{project_id}").json()
    scoped_stats = client.get(f"{PREFIX}/timeline/stats", params={"project_id": project_id}).json()
    feed = client.get(f"{PREFIX}/timeline").json()

    assert overview["counts"]["project_entries"] == scoped_stats["total_entries"] == 7
    assert overview["counts"]["by_kind"] == scoped_stats["by_kind"]
    assert overview["counts"]["workspace_entries"] == feed["total"] == 8


def test_timeline_overview_recent_limit_bounds_page_only(client):
    _clear(client)
    project_id = _seed_everything(client)
    key = f"project:{project_id}"

    full = _overview(client, key, recent_limit=7).json()
    assert len(full["recent_entries"]) == 7

    one = _overview(client, key, recent_limit=1).json()
    assert len(one["recent_entries"]) == 1
    assert one["recent_entries"][0] == full["recent_entries"][0]
    assert one["counts"] == full["counts"]

    for bad in (0, 51):
        response = _overview(client, key, recent_limit=bad)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"


def test_timeline_overview_malformed_key_uses_422(client):
    _clear(client)

    for key in ("bogus:uuid", "asset", f"asset:not-a-uuid", f":{uuid4()}"):
        response = _overview(client, key)
        assert response.status_code == 422
        error = response.json()["error"]
        assert error["code"] == "validation_error"
        assert error["request_id"] == response.headers["X-Request-ID"]


def test_timeline_overview_composite_key_disambiguates_kinds(client):
    _clear(client)
    project_id = _seed_everything(client)
    asset = _seed_asset(client, project_id)

    asset_view = _overview(client, f"asset:{asset.id}")
    assert asset_view.status_code == 200
    assert asset_view.json()["kind"] == "asset"

    # The same UUID used with the wrong kind prefix matches no timeline entry.
    wrong_kind = _overview(client, f"project:{asset.id}")
    assert wrong_kind.status_code == 404
    assert wrong_kind.json()["error"]["code"] == "timeline_entry_not_found"


def test_timeline_overview_deleted_asset_is_not_found(client):
    _clear(client)
    project_id = _seed_everything(client)
    deleted = _seed_asset(client, project_id, status="deleted")

    response = _overview(client, f"asset:{deleted.id}")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "timeline_entry_not_found"


def test_timeline_overview_unknown_project_fallback(client):
    _clear(client)
    asset = _seed_asset(client, uuid4())  # parent project does not exist

    response = _overview(client, f"asset:{asset.id}")
    assert response.status_code == 200
    assert response.json()["project_name"] == "Unknown project"


def test_timeline_overview_is_derived_live_from_the_store(client):
    from app.storage.base import Collections

    _clear(client)
    project = _seed_project(client, uuid4())
    key = f"project:{project.id}"

    first = _overview(client, key).json()
    assert first["counts"]["project_entries"] == 1

    asset = _seed_asset(client, project.id)
    second = _overview(client, key).json()
    assert second["counts"]["project_entries"] == 2
    assert {row["kind"]: row["count"] for row in second["counts"]["by_kind"]}["asset"] == 1

    client.app.state.store.delete(Collections.ASSETS, str(asset.id))
    third = _overview(client, key).json()
    assert third["counts"]["project_entries"] == 1
