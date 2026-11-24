"""Authoritative workspace lineage-board endpoint tests (success + failure paths)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.asset import AssetRelationship
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

_KEYS = {"relationships", "total", "by_type", "generated_at"}
_ROW_KEYS = {
    "id",
    "from_asset_id",
    "to_asset_id",
    "from_asset_name",
    "to_asset_name",
    "from_asset_type",
    "to_asset_type",
    "project_id",
    "project_name",
    "type",
    "created_at",
    "counts",
}
_COUNT_KEYS = {"source_upstream", "source_downstream", "source_types", "project_relationships"}
_TYPES = ("derived_from", "variant_of", "uses_input", "related_to", "duplicate_of")


def _board(client, **params):
    return client.get(f"{PREFIX}/workspace/lineage", params=params)


def _clear(client):
    client.app.state.store.clear()


def _project(client, name):
    created = client.post(f"{PREFIX}/projects", json={"name": name})
    assert created.status_code == 201, created.text
    return created.json()


def _asset(client, project_id, name):
    created = client.post(
        f"{PREFIX}/assets/register",
        json={
            "project_id": project_id,
            "type": "image",
            "name": name,
            "storage": {
                "backend": "local",
                "key": f"Output/{name}.png",
                "size_bytes": 16,
                "content_type": "image/png",
            },
        },
    )
    assert created.status_code == 201, created.text
    return created.json()


def _link(client, from_id, to_id, rel_type="derived_from", *, age_seconds=0):
    """Put a typed relationship directly in the authoritative store."""
    rel = AssetRelationship(
        id=uuid4(),
        from_asset_id=from_id,
        to_asset_id=to_id,
        type=rel_type,
        created_at=utcnow() - timedelta(seconds=age_seconds),
    )
    client.app.state.store.put(
        Collections.ASSET_RELATIONSHIPS,
        str(rel.id),
        rel.model_dump(mode="json"),
    )
    return rel


def test_workspace_lineage_empty_store_is_zero_filled(client):
    _clear(client)

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == _KEYS
    assert body["relationships"] == []
    assert body["total"] == 0
    assert [bucket["type"] for bucket in body["by_type"]] == list(_TYPES)
    assert all(bucket["count"] == 0 for bucket in body["by_type"])
    assert body["generated_at"]
    assert response.headers["X-Request-ID"]


def test_workspace_lineage_rows_agree_with_single_relationship_overview(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    a = _asset(client, alpha["id"], "Source")
    b = _asset(client, alpha["id"], "Target")
    rel = _link(client, a["id"], b["id"], "derived_from")

    response = _board(client)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    assert len(body["relationships"]) == 1

    row = body["relationships"][0]
    assert set(row) == _ROW_KEYS
    assert set(row["counts"]) == _COUNT_KEYS
    overview = client.get(f"{PREFIX}/lineage/{rel.id}/overview").json()
    for key in _ROW_KEYS:
        assert row[key] == overview[key], key
    assert response.headers["X-Request-ID"]


def test_workspace_lineage_newest_first_with_stable_tiebreak(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    a = _asset(client, alpha["id"], "Source")
    b = _asset(client, alpha["id"], "Target")

    newest = _link(client, a["id"], b["id"], "derived_from", age_seconds=0)
    middle = _link(client, a["id"], b["id"], "related_to", age_seconds=5)
    oldest = _link(client, a["id"], b["id"], "uses_input", age_seconds=10)

    rows = _board(client).json()["relationships"]
    assert [row["id"] for row in rows] == [str(newest.id), str(middle.id), str(oldest.id)]


def test_workspace_lineage_by_type_agrees_with_stats(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    a = _asset(client, alpha["id"], "Source")
    b = _asset(client, alpha["id"], "Target")
    _link(client, a["id"], b["id"], "derived_from")
    _link(client, a["id"], b["id"], "derived_from")
    _link(client, a["id"], b["id"], "uses_input")

    body = _board(client).json()
    stats = client.get(f"{PREFIX}/lineage/stats").json()
    assert body["total"] == stats["total_relationships"] == 3
    assert body["by_type"] == [
        {"type": bucket["type"], "count": bucket["count"]}
        for bucket in stats["by_type"]
    ]
    assert {bucket["type"]: bucket["count"] for bucket in body["by_type"]} == {
        "derived_from": 2,
        "variant_of": 0,
        "uses_input": 1,
        "related_to": 0,
        "duplicate_of": 0,
    }
    assert sum(bucket["count"] for bucket in body["by_type"]) == body["total"]


def test_workspace_lineage_project_scope_and_unknown_project_404(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    beta = _project(client, "Beta")
    a = _asset(client, alpha["id"], "AlphaSource")
    a_target = _asset(client, alpha["id"], "AlphaTarget")
    b = _asset(client, beta["id"], "BetaSource")
    b_target = _asset(client, beta["id"], "BetaTarget")
    a_rel = _link(client, a["id"], a_target["id"])
    _link(client, b["id"], b_target["id"])

    scoped = _board(client, project_id=alpha["id"])
    assert scoped.status_code == 200, scoped.text
    body = scoped.json()
    assert body["total"] == 1
    assert [(row["id"], row["project_name"]) for row in body["relationships"]] == [
        (str(a_rel.id), "Alpha")
    ]

    missing = _board(client, project_id=str(uuid4()))
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]


def test_workspace_lineage_excludes_deleted_source_keeps_deleted_target(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    source = _asset(client, alpha["id"], "LiveSource")
    dead_source = _asset(client, alpha["id"], "DeadSource")
    target = _asset(client, alpha["id"], "LiveTarget")
    dead_target = _asset(client, alpha["id"], "DeadTarget")
    kept = _link(client, source["id"], target["id"], "derived_from")
    _link(client, dead_source["id"], target["id"], "derived_from")
    target_link = _link(client, source["id"], dead_target["id"], "uses_input")

    deleted = client.delete(f"{PREFIX}/assets/{dead_source['id']}")
    assert deleted.status_code in (200, 204), deleted.text
    deleted = client.delete(f"{PREFIX}/assets/{dead_target['id']}")
    assert deleted.status_code in (200, 204), deleted.text

    body = _board(client, project_id=alpha["id"]).json()
    assert body["total"] == 2
    rows = {row["id"]: row for row in body["relationships"]}
    assert set(rows) == {str(kept.id), str(target_link.id)}
    # A soft-deleted target keeps the link with stable fallbacks.
    assert rows[str(target_link.id)]["to_asset_name"] == "Unknown asset"
    assert rows[str(target_link.id)]["to_asset_type"] is None


def test_workspace_lineage_limit_bounds_page_only(client):
    _clear(client)
    alpha = _project(client, "Alpha")
    a = _asset(client, alpha["id"], "Source")
    b = _asset(client, alpha["id"], "Target")
    for _ in range(3):
        _link(client, a["id"], b["id"])

    assert _board(client, limit=0).status_code == 422
    assert _board(client, limit=101).status_code == 422

    body = _board(client, limit=2).json()
    assert len(body["relationships"]) == 2
    assert body["total"] == 3
    assert sum(bucket["count"] for bucket in body["by_type"]) == 3


def test_workspace_lineage_invalid_filters_use_shared_422(client):
    _clear(client)
    for params in ({"project_id": "not-a-uuid"}, {"limit": "many"}):
        response = _board(client, **params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "validation_error"
        assert response.headers["X-Request-ID"]
