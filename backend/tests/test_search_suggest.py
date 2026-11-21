"""Authoritative cross-domain search autocomplete endpoint tests (success + failure)."""

from __future__ import annotations

from datetime import timedelta
from uuid import uuid4

from app.schemas.common import utcnow

from .conftest import PREFIX

_KEYS = {"query", "suggestions", "total"}


def _suggest(client, q, **params):
    return client.get(f"{PREFIX}/search/suggest", params={"q": q, **params})


def _clear(client):
    client.app.state.store.clear()


def _project(client, name="Search Suggest Project"):
    response = client.post(f"{PREFIX}/projects", json={"name": name})
    assert response.status_code == 201
    return response.json()


def _asset(client, project_id, name="Hero", **extra):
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


def _seed_conversation(client, project_id, title="Seeded conversation"):
    from app.schemas.conversation import Conversation
    from app.storage.base import Collections

    now = utcnow()
    conversation = Conversation(
        id=uuid4(),
        project_id=project_id,
        title=title,
        created_by=uuid4(),
        created_at=now - timedelta(hours=2),
        updated_at=now,
    )
    client.app.state.store.put(
        Collections.CONVERSATIONS,
        str(conversation.id),
        conversation.model_dump(mode="json"),
    )
    return conversation


def test_search_suggest_empty_store_returns_empty_page(client):
    _clear(client)

    response = _suggest(client, "hero")
    assert response.status_code == 200
    assert response.headers["X-Request-ID"]

    body = response.json()
    assert set(body) == _KEYS
    assert body["query"] == "hero"
    assert body["suggestions"] == []
    assert body["total"] == 0


def test_search_suggest_derives_compact_items_across_kinds(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]
    a = _asset(client, p, "Hero Asset", tags=["hero-tag"])
    c = _seed_conversation(client, p, "Hero Conversation")

    body = _suggest(client, "hero").json()
    assert body["total"] == 3
    suggestions = body["suggestions"]
    assert set(suggestions[0]) == {"kind", "id", "label", "sublabel", "score"}

    by_id = {item["id"]: item for item in suggestions}
    assert by_id[p]["kind"] == "project"
    assert by_id[p]["label"] == "Hero Project"
    assert by_id[a["id"]]["kind"] == "asset"
    assert by_id[a["id"]]["label"] == "Hero Asset"
    assert by_id[str(c.id)]["kind"] == "conversation"
    assert by_id[str(c.id)]["label"] == "Hero Conversation"

    # Scores are bounded and deterministic (all prefix matches score 1.0).
    assert all(0.0 <= item["score"] <= 1.0 for item in suggestions)
    assert all(item["score"] == 1.0 for item in suggestions)


def test_search_suggest_order_matches_full_search(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]
    _asset(client, p, "Hero Asset")
    _seed_conversation(client, p, "Hero Conversation")

    suggest_body = _suggest(client, "hero").json()
    search_body = client.get(f"{PREFIX}/search", params={"q": "hero"}).json()

    assert [item["id"] for item in suggest_body["suggestions"]] == [
        result["id"] for result in search_body["results"]
    ]
    assert [item["kind"] for item in suggest_body["suggestions"]] == [
        result["kind"] for result in search_body["results"]
    ]


def test_search_suggest_excludes_soft_deleted_assets(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]
    a = _asset(client, p, "Hero Asset")

    before = _suggest(client, "hero").json()
    assert before["total"] == 2  # project + asset

    assert client.delete(f"{PREFIX}/assets/{a['id']}").status_code == 204

    after = _suggest(client, "hero").json()
    assert after["total"] == 1
    assert all(item["kind"] != "asset" for item in after["suggestions"])


def test_search_suggest_matches_asset_tags(client):
    _clear(client)
    p = _project(client, "Plain Project")["id"]
    a = _asset(client, p, "Unrelated Name", tags=["herotag"])

    body = _suggest(client, "herotag").json()
    assert body["total"] == 1
    assert body["suggestions"][0]["id"] == a["id"]
    assert body["suggestions"][0]["kind"] == "asset"
    # A tag match scores at 75% of a name match; prefix name matches are 1.0.
    assert body["suggestions"][0]["score"] == 0.75


def test_search_suggest_kind_filter_narrows_results(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]
    _asset(client, p, "Hero Asset")
    _seed_conversation(client, p, "Hero Conversation")

    assets = _suggest(client, "hero", kind="asset").json()
    assert assets["total"] == 1
    assert all(item["kind"] == "asset" for item in assets["suggestions"])

    projects = _suggest(client, "hero", kind="project").json()
    assert projects["total"] == 1
    assert projects["suggestions"][0]["id"] == p


def test_search_suggest_total_counts_before_limit_page(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]
    _asset(client, p, "Hero Asset One")
    _asset(client, p, "Hero Asset Two")
    _asset(client, p, "Hero Asset Three")
    _seed_conversation(client, p, "Hero Conversation")

    all_items = _suggest(client, "hero").json()
    assert all_items["total"] == 5

    paged = _suggest(client, "hero", limit=2).json()
    assert paged["total"] == 5  # whole-scope count unchanged by the page
    assert len(paged["suggestions"]) == 2
    assert paged["suggestions"] == all_items["suggestions"][:2]


def test_search_suggest_blank_query_is_empty_not_error(client):
    _clear(client)
    _project(client, "Hero Project")

    # The router enforces a non-empty q; whitespace-only passes length validation
    # but the repository treats it as blank and returns an empty page.
    response = _suggest(client, "   ")
    assert response.status_code == 200
    assert response.json() == {"query": "   ", "suggestions": [], "total": 0}


def test_search_suggest_validation_failures(client):
    _clear(client)

    missing = client.get(f"{PREFIX}/search/suggest")
    assert missing.status_code == 422
    assert missing.json()["error"]["code"] == "validation_error"
    assert missing.headers["X-Request-ID"]

    blank = _suggest(client, "")
    assert blank.status_code == 422
    assert blank.json()["error"]["code"] == "validation_error"

    too_long = _suggest(client, "x" * 201)
    assert too_long.status_code == 422

    bad_kind = _suggest(client, "hero", kind="unknown")
    assert bad_kind.status_code == 422
    assert bad_kind.json()["error"]["code"] == "validation_error"

    error = bad_kind.json()["error"]
    assert error["request_id"] == bad_kind.headers["X-Request-ID"]

    for bad_limit in (0, 51):
        bad = _suggest(client, "hero", limit=bad_limit)
        assert bad.status_code == 422
        assert bad.json()["error"]["code"] == "validation_error"


def test_search_suggest_literal_path_is_not_parsed_as_a_kind(client):
    _clear(client)
    p = _project(client, "Hero Project")["id"]

    # "/search/suggest" is a literal path; it must not collide with the search
    # query endpoint or be interpreted as a segment of another route.
    response = _suggest(client, "hero")
    assert response.status_code == 200
    assert response.json()["suggestions"][0]["id"] == p
