"""Authoritative tag statistics endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KEYS = {
    "total_tags",
    "tagged_assets",
    "total_assignments",
    "average_tags_per_asset",
    "most_used_tag",
    "most_used_count",
    "by_project",
    "generated_at",
}


def _stats(client, **params):
    return client.get(f"{PREFIX}/tags/stats", params=params)


def _facets(client, **params):
    return client.get(f"{PREFIX}/tags", params=params).json()


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Tag Stats Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name, **extra):
    payload = {
        "project_id": project_id,
        "type": "image",
        "name": name,
        "storage": {
            "backend": "local",
            "key": f"Output/{name}.png",
            "size_bytes": 0,
            "content_type": "image/png",
        },
        **extra,
    }
    response = client.post(f"{PREFIX}/assets/register", json=payload)
    assert response.status_code == 201
    return response.json()


def test_tag_stats_empty_workspace_is_zero_filled(client):
    _clear(client)

    response = _stats(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["total_tags"] == 0
    assert body["tagged_assets"] == 0
    assert body["total_assignments"] == 0
    assert body["average_tags_per_asset"] == 0.0
    assert body["most_used_tag"] is None
    assert body["most_used_count"] == 0
    assert body["by_project"] == []
    assert body["generated_at"]


def test_tag_stats_derives_counts_facet_agreement_and_recency(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A", tags=["hero", "approved", "hero"])
    _asset(client, p1, "B", tags=["hero", "concept"])
    _asset(client, p1, "C", tags=[])
    _asset(client, p2, "D", tags=["villain"])

    body = _stats(client).json()
    assert body["total_tags"] == 4  # hero, approved, concept, villain
    assert body["tagged_assets"] == 3  # A, B, D (C is untagged)
    assert body["total_assignments"] == 5  # A:2, B:2, D:1 (dupe hero counted once)
    assert body["average_tags_per_asset"] == 1.667  # 5 / 3, 3 decimals
    assert body["most_used_tag"] == "hero"
    assert body["most_used_count"] == 2

    # The snapshot cannot drift from the facet index it aggregates.
    index = _facets(client)
    assert index["total"] == body["total_tags"]
    assert sum(facet["count"] for facet in index["tags"]) == body["total_assignments"]

    # by_project: P1 has 4 assignments, P2 has 1; ordered descending.
    assert [entry["project_id"] for entry in body["by_project"]] == [p1, p2]
    assert body["by_project"][0] == {
        "project_id": p1,
        "tags": 3,
        "tagged_assets": 2,
        "assignments": 4,
    }
    assert body["by_project"][1] == {
        "project_id": p2,
        "tags": 1,
        "tagged_assets": 1,
        "assignments": 1,
    }


def test_tag_stats_excludes_deleted_assets_and_deduplicates_tags(client):
    _clear(client)
    project = _project(client)["id"]
    _asset(client, project, "Keep", tags=["kept", "shared"])
    gone = _asset(client, project, "Gone", tags=["removed", "shared"])

    assert client.delete(f"{PREFIX}/assets/{gone['id']}").status_code == 204

    body = _stats(client).json()
    assert body["total_tags"] == 2  # kept, shared (removed is gone)
    assert body["tagged_assets"] == 1
    assert body["total_assignments"] == 2
    assert body["most_used_tag"] == "kept"  # lexical tie-break with "shared"
    assert body["most_used_count"] == 1
    assert body["by_project"][0]["assignments"] == 2


def test_tag_stats_project_scope_counts_only_scoped_assets(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A", tags=["hero", "concept"])
    _asset(client, p2, "B", tags=["villain"])

    scoped = _stats(client, project_id=p1).json()
    assert scoped["total_tags"] == 2
    assert scoped["tagged_assets"] == 1
    assert scoped["total_assignments"] == 2
    assert [entry["project_id"] for entry in scoped["by_project"]] == [p1]

    global_body = _stats(client).json()
    assert global_body["total_tags"] == 3
    assert global_body["tagged_assets"] == 2


def test_tag_stats_most_used_tie_break_is_deterministic(client):
    _clear(client)
    project = _project(client)["id"]
    # Two tags tied on count: lexical (case-insensitive) order wins.
    _asset(client, project, "A", tags=["zeta", "Alpha"])

    body = _stats(client).json()
    assert body["most_used_tag"] == "Alpha"
    assert body["most_used_count"] == 1


def test_tag_stats_unknown_and_malformed_project(client):
    _clear(client)

    missing = _stats(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]

    malformed = _stats(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]


def test_tag_stats_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)["id"]

    before = _stats(client).json()
    assert before["total_tags"] == 0

    asset = _asset(client, project, "A", tags=["new", "fresh"])
    after_create = _stats(client).json()
    assert after_create["total_tags"] == 2
    assert after_create["tagged_assets"] == 1

    updated = client.patch(
        f"{PREFIX}/assets/{asset['id']}",
        json={"tags": ["only"]},
    )
    assert updated.status_code == 200
    after_update = _stats(client).json()
    assert after_update["total_tags"] == 1
    assert after_update["most_used_tag"] == "only"

    deleted = client.delete(f"{PREFIX}/assets/{asset['id']}")
    assert deleted.status_code == 204
    after_delete = _stats(client).json()
    assert after_delete["total_tags"] == 0
    assert after_delete["by_project"] == []
