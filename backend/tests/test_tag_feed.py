"""Authoritative tag feed endpoint tests (success + failure paths)."""

from __future__ import annotations

from uuid import uuid4

from .conftest import PREFIX

_KEYS = {"items", "total", "generated_at"}
_ITEM_KEYS = {"tag", "asset_count", "project_count", "newest_asset_at"}


def _feed(client, **params):
    return client.get(f"{PREFIX}/tags/feed", params=params)


def _facets(client, **params):
    return client.get(f"{PREFIX}/tags", params=params).json()


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Tag Feed Project"):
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


def test_tag_feed_empty_workspace_is_zero_filled(client):
    _clear(client)

    response = _feed(client)
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["items"] == []
    assert body["total"] == 0
    assert body["generated_at"]


def test_tag_feed_derives_counts_and_facet_agreement(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A", tags=["hero", "approved", "hero"])
    _asset(client, p1, "B", tags=["hero", "concept"])
    _asset(client, p2, "D", tags=["villain"])

    body = _feed(client).json()
    assert body["total"] == 4  # hero, approved, concept, villain
    by_tag = {item["tag"]: item for item in body["items"]}
    assert set(by_tag) == {"hero", "approved", "concept", "villain"}

    for item in body["items"]:
        assert set(item) == _ITEM_KEYS

    # Deduplicated per asset: hero on A (once) + B = 2 distinct assets, one project.
    assert by_tag["hero"]["asset_count"] == 2
    assert by_tag["hero"]["project_count"] == 1
    assert by_tag["approved"]["asset_count"] == 1
    assert by_tag["villain"]["project_count"] == 1
    assert all(item["newest_asset_at"] for item in body["items"])

    # Every row's asset count equals that tag's /tags facet count — the feed
    # cannot drift from the authoritative facet index it derives from.
    index = _facets(client)
    facet_counts = {facet["name"]: facet["count"] for facet in index["tags"]}
    for tag, item in by_tag.items():
        assert item["asset_count"] == facet_counts[tag]


def test_tag_feed_newest_first_with_case_insensitive_tie_break(client):
    _clear(client)
    project = _project(client)["id"]

    # One asset with three tags → identical newest_asset_at for all three, so
    # the case-insensitive tag tie-break decides the order (Alpha, beta, zeta).
    _asset(client, project, "A", tags=["zeta", "beta", "Alpha"])

    body = _feed(client).json()
    assert [item["tag"] for item in body["items"]] == ["Alpha", "beta", "zeta"]


def test_tag_feed_orders_by_newest_tagged_asset(client):
    _clear(client)
    project = _project(client)["id"]

    _asset(client, project, "Older", tags=["older"])
    _asset(client, project, "Newer", tags=["newer"])

    body = _feed(client).json()
    assert [item["tag"] for item in body["items"]] == ["newer", "older"]


def test_tag_feed_excludes_deleted_assets_and_deduplicates_tags(client):
    _clear(client)
    project = _project(client)["id"]
    _asset(client, project, "Keep", tags=["kept", "shared"])
    gone = _asset(client, project, "Gone", tags=["removed", "shared"])

    assert client.delete(f"{PREFIX}/assets/{gone['id']}").status_code == 204

    body = _feed(client).json()
    tags = {item["tag"] for item in body["items"]}
    assert tags == {"kept", "shared"}  # "removed" is gone with the deleted asset
    assert body["total"] == 2
    shared = next(item for item in body["items"] if item["tag"] == "shared")
    assert shared["asset_count"] == 1  # only "Keep" remains


def test_tag_feed_project_scope_counts_only_scoped_assets(client):
    _clear(client)
    p1 = _project(client, "P1")["id"]
    p2 = _project(client, "P2")["id"]

    _asset(client, p1, "A", tags=["hero", "shared"])
    _asset(client, p2, "B", tags=["shared", "villain"])

    scoped = _feed(client, project_id=p1).json()
    assert {item["tag"] for item in scoped["items"]} == {"hero", "shared"}
    hero = next(item for item in scoped["items"] if item["tag"] == "hero")
    shared = next(item for item in scoped["items"] if item["tag"] == "shared")
    assert hero["asset_count"] == 1
    assert shared["asset_count"] == 1  # only P1's asset counted
    assert all(item["project_count"] == 1 for item in scoped["items"])

    global_body = _feed(client).json()
    global_shared = next(item for item in global_body["items"] if item["tag"] == "shared")
    assert global_shared["asset_count"] == 2
    assert global_shared["project_count"] == 2
    assert global_body["total"] == 3


def test_tag_feed_limit_bounds_page_but_not_total(client):
    _clear(client)
    project = _project(client)["id"]
    _asset(client, project, "A", tags=["a", "b", "c"])

    full = _feed(client).json()
    assert full["total"] == 3
    assert len(full["items"]) == 3

    paged = _feed(client, limit=2).json()
    assert paged["total"] == 3  # whole-scope total is not bounded by the page
    assert len(paged["items"]) == 2


def test_tag_feed_unknown_and_malformed_project_and_limit(client):
    _clear(client)

    missing = _feed(client, project_id=uuid4())
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "project_not_found"
    assert missing.headers["X-Request-ID"]

    malformed = _feed(client, project_id="not-a-uuid")
    assert malformed.status_code == 422
    error = malformed.json()["error"]
    assert error["code"] == "validation_error"
    assert error["request_id"] == malformed.headers["X-Request-ID"]

    for bad_limit in (0, 201):
        invalid = _feed(client, limit=bad_limit)
        assert invalid.status_code == 422
        assert invalid.json()["error"]["code"] == "validation_error"


def test_tag_feed_is_derived_live_from_the_store(client):
    _clear(client)
    project = _project(client)["id"]

    before = _feed(client).json()
    assert before["total"] == 0

    asset = _asset(client, project, "A", tags=["new", "fresh"])
    after_create = _feed(client).json()
    assert {item["tag"] for item in after_create["items"]} == {"new", "fresh"}
    assert after_create["total"] == 2

    updated = client.patch(
        f"{PREFIX}/assets/{asset['id']}",
        json={"tags": ["only"]},
    )
    assert updated.status_code == 200
    after_update = _feed(client).json()
    assert [item["tag"] for item in after_update["items"]] == ["only"]

    deleted = client.delete(f"{PREFIX}/assets/{asset['id']}")
    assert deleted.status_code == 204
    after_delete = _feed(client).json()
    assert after_delete["total"] == 0
    assert after_delete["items"] == []
