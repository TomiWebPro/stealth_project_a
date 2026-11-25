"""Dev-local auth/session and organization endpoint tests."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from uuid import uuid4

from app.errors import ApiError
from app.schemas.auth import RefreshRequest
from app.schemas.common import utcnow
from app.storage.base import Collections

from .conftest import PREFIX

EMAIL = "dev@studio.local"
PASSWORD = "studio-dev"


def _login(client, email=EMAIL, password=PASSWORD):
    return client.post(f"{PREFIX}/auth/login", json={"email": email, "password": password})


def _bearer(token):
    return {"Authorization": f"Bearer {token}"}


# --- Login / refresh --------------------------------------------------------


def test_login_success(client, settings):
    response = _login(client)
    assert response.status_code == 200
    body = response.json()
    user = body["user"]
    assert user["email"] == EMAIL
    assert user["id"] == str(settings.default_user_id)
    tokens = body["tokens"]
    assert tokens["token_type"] == "bearer"
    assert tokens["expires_in"] > 0
    assert tokens["access_token"] and tokens["refresh_token"]


def test_login_bad_password(client):
    response = _login(client, password="wrong")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_login_unknown_email(client):
    response = _login(client, email="someone@elsewhere.test")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_login_invalid_email_shape(client):
    response = _login(client, email="not-an-email")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_refresh_rotates_tokens(client):
    tokens = _login(client).json()["tokens"]
    response = client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert response.status_code == 200
    new_tokens = response.json()
    assert new_tokens["access_token"] != tokens["access_token"]
    assert new_tokens["refresh_token"] != tokens["refresh_token"]
    # Old refresh token is invalid after rotation.
    replay = client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert replay.status_code == 401
    assert replay.json()["error"]["code"] == "invalid_refresh_token"
    # Rotation retires the old access token too; it cannot silently reissue a
    # fresh pair through the session read endpoint.
    old_access = client.get(
        f"{PREFIX}/auth/session", headers=_bearer(tokens["access_token"])
    )
    assert old_access.status_code == 401
    assert old_access.json()["error"]["code"] == "invalid_token"
    assert client.get(
        f"{PREFIX}/auth/me", headers=_bearer(new_tokens["access_token"])
    ).status_code == 200


def test_concurrent_refresh_rotation_has_one_winner(client):
    tokens = _login(client).json()["tokens"]
    repo = client.app.state.repositories.auth
    barrier = Barrier(2)

    def rotate(_):
        barrier.wait(timeout=5)
        try:
            return repo.refresh(RefreshRequest(refresh_token=tokens["refresh_token"]))
        except ApiError as exc:
            return exc

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(rotate, range(2)))

    pairs = [result for result in results if not isinstance(result, ApiError)]
    errors = [result for result in results if isinstance(result, ApiError)]
    assert len(pairs) == 1
    assert len(errors) == 1
    assert errors[0].status_code == 401
    assert errors[0].code == "invalid_refresh_token"
    assert client.get(
        f"{PREFIX}/auth/me", headers=_bearer(pairs[0].access_token)
    ).status_code == 200


def test_refresh_with_access_token_rejected(client):
    tokens = _login(client).json()["tokens"]
    response = client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": tokens["access_token"]}
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_refresh_token"


def test_refresh_unknown_token(client):
    response = client.post(f"{PREFIX}/auth/refresh", json={"refresh_token": "bogus"})
    assert response.status_code == 401


# --- Session / me -----------------------------------------------------------


def test_me_with_bearer(client):
    tokens = _login(client).json()["tokens"]
    response = client.get(f"{PREFIX}/auth/me", headers=_bearer(tokens["access_token"]))
    assert response.status_code == 200
    assert response.json()["email"] == EMAIL


def test_me_requires_bearer(client):
    response = client.get(f"{PREFIX}/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_me_bad_token(client):
    response = client.get(f"{PREFIX}/auth/me", headers=_bearer("not-a-token"))
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


def test_session_returns_user_and_tokens(client):
    tokens = _login(client).json()["tokens"]
    response = client.get(
        f"{PREFIX}/auth/session", headers=_bearer(tokens["access_token"])
    )
    assert response.status_code == 200
    body = response.json()
    assert body["user"]["email"] == EMAIL
    assert body["tokens"]["access_token"] == tokens["access_token"]


def test_session_does_not_reissue_tokens_when_refresh_expires(client):
    tokens = _login(client).json()["tokens"]
    store = client.app.state.store
    refresh = store.get(Collections.AUTH_TOKENS, tokens["refresh_token"])
    refresh["expires_at"] = (utcnow() - timedelta(seconds=1)).isoformat()
    store.put(Collections.AUTH_TOKENS, tokens["refresh_token"], refresh)
    token_count = len(store.all(Collections.AUTH_TOKENS))

    response = client.get(
        f"{PREFIX}/auth/session", headers=_bearer(tokens["access_token"])
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"
    assert len(store.all(Collections.AUTH_TOKENS)) == token_count


# --- Logout -----------------------------------------------------------------


def test_logout_revokes_access_and_refresh_tokens(client):
    tokens = _login(client).json()["tokens"]
    store = client.app.state.store

    response = client.post(
        f"{PREFIX}/auth/logout", headers=_bearer(tokens["access_token"])
    )
    assert response.status_code == 204, response.text
    assert response.content == b""
    assert response.headers["X-Request-ID"]
    assert store.get(Collections.AUTH_TOKENS, tokens["access_token"]) is None
    assert store.get(Collections.AUTH_TOKENS, tokens["refresh_token"]) is None

    for path in ("session", "me"):
        revoked = client.get(
            f"{PREFIX}/auth/{path}", headers=_bearer(tokens["access_token"])
        )
        assert revoked.status_code == 401
        assert revoked.json()["error"]["code"] == "invalid_token"
        assert revoked.headers["X-Request-ID"]
    replay = client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert replay.status_code == 401
    assert replay.json()["error"]["code"] == "invalid_refresh_token"


def test_logout_requires_bearer_and_rejects_unknown_tokens(client):
    missing = client.post(f"{PREFIX}/auth/logout")
    assert missing.status_code == 401
    assert missing.json()["error"]["code"] == "unauthorized"
    assert missing.headers["X-Request-ID"]

    unknown = client.post(f"{PREFIX}/auth/logout", headers=_bearer("not-a-token"))
    assert unknown.status_code == 401
    assert unknown.json()["error"]["code"] == "invalid_token"
    assert unknown.headers["X-Request-ID"]


def test_logout_rejects_refresh_token_without_revoking_session(client):
    tokens = _login(client).json()["tokens"]
    response = client.post(
        f"{PREFIX}/auth/logout", headers=_bearer(tokens["refresh_token"])
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"
    assert client.get(
        f"{PREFIX}/auth/me", headers=_bearer(tokens["access_token"])
    ).status_code == 200


def test_logout_only_revokes_the_current_session(client):
    first = _login(client).json()["tokens"]
    second = _login(client).json()["tokens"]
    assert client.post(
        f"{PREFIX}/auth/logout", headers=_bearer(first["access_token"])
    ).status_code == 204

    assert client.get(
        f"{PREFIX}/auth/me", headers=_bearer(first["access_token"])
    ).status_code == 401
    assert client.get(
        f"{PREFIX}/auth/me", headers=_bearer(second["access_token"])
    ).status_code == 200
    assert client.post(
        f"{PREFIX}/auth/refresh", json={"refresh_token": second["refresh_token"]}
    ).status_code == 200


def test_logout_rejects_expired_access_token(client):
    tokens = _login(client).json()["tokens"]
    store = client.app.state.store
    access = store.get(Collections.AUTH_TOKENS, tokens["access_token"])
    access["expires_at"] = (utcnow() - timedelta(seconds=1)).isoformat()
    store.put(Collections.AUTH_TOKENS, tokens["access_token"], access)

    response = client.post(
        f"{PREFIX}/auth/logout", headers=_bearer(tokens["access_token"])
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "token_expired"
    assert response.headers["X-Request-ID"]
    assert store.get(Collections.AUTH_TOKENS, tokens["access_token"]) is not None


# --- Organizations ----------------------------------------------------------


def test_list_organizations(client, settings):
    response = client.get(f"{PREFIX}/orgs")
    assert response.status_code == 200
    orgs = response.json()
    assert len(orgs) == 1
    assert orgs[0]["id"] == str(settings.default_org_id)
    assert orgs[0]["slug"] == "studio"
    # Alias route used by older clients.
    assert client.get(f"{PREFIX}/organizations").json() == orgs


def test_create_organization(client):
    response = client.post(
        f"{PREFIX}/orgs", json={"name": "Agency", "slug": "agency"}
    )
    assert response.status_code == 201
    org = response.json()
    assert org["slug"] == "agency"
    assert client.get(f"{PREFIX}/orgs/{org['id']}").json() == org


def test_create_organization_duplicate_slug(client):
    assert client.post(
        f"{PREFIX}/orgs", json={"name": "Agency", "slug": "agency"}
    ).status_code == 201
    response = client.post(
        f"{PREFIX}/orgs", json={"name": "Other", "slug": "agency"}
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "slug_exists"


def test_get_missing_organization(client):
    response = client.get(f"{PREFIX}/orgs/{uuid4()}")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "organization_not_found"


# --- Members ----------------------------------------------------------------


def test_list_members_seeded_owner(client, settings):
    org_id = str(settings.default_org_id)
    response = client.get(f"{PREFIX}/orgs/{org_id}/members")
    assert response.status_code == 200
    members = response.json()
    assert len(members) == 1
    assert members[0]["user_id"] == str(settings.default_user_id)
    assert members[0]["role"] == "owner"


def test_invite_member(client, settings):
    org_id = str(settings.default_org_id)
    response = client.post(
        f"{PREFIX}/orgs/{org_id}/members",
        json={"email": "artist@studio.local", "role": "member"},
    )
    assert response.status_code == 201
    member = response.json()
    assert member["email"] == "artist@studio.local"
    assert member["role"] == "member"
    emails = {item["email"] for item in client.get(f"{PREFIX}/orgs/{org_id}/members").json()}
    assert emails == {"dev@studio.local", "artist@studio.local"}


def test_invite_duplicate_member(client, settings):
    org_id = str(settings.default_org_id)
    payload = {"email": "artist@studio.local"}
    assert client.post(f"{PREFIX}/orgs/{org_id}/members", json=payload).status_code == 201
    response = client.post(f"{PREFIX}/orgs/{org_id}/members", json=payload)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "member_exists"


def test_members_missing_org(client):
    response = client.get(f"{PREFIX}/orgs/{uuid4()}/members")
    assert response.status_code == 404
