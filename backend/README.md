# Studio Platform Backend

FastAPI application implementing the stable application API (`/api/v1`). The
backend is authoritative for jobs and assets; routers depend only on contracts
in `app/schemas`, never on provider/GPU internals.

## Run

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

OpenAPI docs: `http://127.0.0.1:8000/docs`.

`python` is not available on all dev machines; use `python3` (or activate a
virtualenv, which provides `python`).

## Storage

| `STUDIO_STORAGE` | Behaviour |
| --- | --- |
| `memory` (default) | Process-local, discarded on restart. Used by tests. |
| `sqlite` | Durable local JSON-document store at `STUDIO_SQLITE_PATH`. |

Both implement `app.storage.base.DocumentStore`, so a PostgreSQL-backed store
can be added without changing routers or repositories.

Other environment variables:

- `STUDIO_SQLITE_PATH` (default `data/studio.db`)
- `STUDIO_UPLOAD_DIR` (default `data/uploads`)
- `STUDIO_ROOT` (default `data/studio`) — on-disk project tree root
- `STUDIO_MAX_UPLOAD_BYTES` (default 512 MiB)
- `STUDIO_STORAGE_QUOTA_BYTES` (default 10 GiB) — reported by `/storage/stats`
- `STUDIO_DEFAULT_ORG_ID`, `STUDIO_DEFAULT_USER_ID`
- `STUDIO_CORS_ORIGINS` (comma separated), `STUDIO_CORS_ALLOW_CREDENTIALS`

## Endpoints

All paths are prefixed with `/api/v1`.

- **Core:** `GET /health`, `GET /version`
- **Activity:** `GET /activity?project_id=&kind=&limit=` — newest-first workspace
  activity (asset/publish/job/comment events with actor and project context)
  derived from the authoritative stores; scoped by `project_id` or workspace-wide
  `GET /activity/stats?project_id=` — authoritative activity metrics (zero-filled
  per-kind breakdown, per-project event/participant counts, distinct participant
  total and newest-event recency) derived from the same event stream; optional
  project scope with shared 404/422 envelopes;
  `GET /activity/overview?project_id=&recent_limit=` — authoritative activity-domain
  dashboard snapshot derived from the same event stream as the feed/stats (no
  second index) — whole-scope event/participant counts and zero-filled per-kind
  and per-project breakdowns reusing `/activity/stats`, the whole-scope newest-event
  recency and a bounded newest-first `recent_events` page reusing the feed event
  shape; recency is whole-scope (never bounded by the page); optional project scope
  with shared 404 `project_not_found` / 422 `validation_error` envelopes and the
  request-id header;
  `GET /activity/{event_id}/overview?recent_limit=` — authoritative single-event
  snapshot (identity + joined project name, project-scoped counts reusing the
  `/activity/stats` buckets plus workspace context, and a bounded newest-first
  sibling page); malformed id → shared 422, unknown event → shared 404
  `activity_not_found`;
  `GET /activity/calendar?project_id=&limit=` — authoritative daily activity
  calendar (newest-first page of active UTC days, each with a zero-filled per-kind
  breakdown, whole-scope day/event totals and newest-event recency) derived from
  the same event stream; optional project scope with shared 404 `project_not_found`
  / 422 `validation_error` envelopes and the request-id header
- **Dashboard:** `GET /dashboard?recent_limit=` — authoritative workspace snapshot
  (entity counts, zero-filled job-status/asset-type breakdowns and the newest
  jobs/assets) derived from the stores; deleted assets are excluded
- **Workspace health:** `GET /workspace/health?project_id=` — authoritative
  readiness snapshot deriving provider-fleet availability, active/failed job
  counts, storage usage versus the configured quota (live assets only) and
  extension trust flags fresh from the same stores as the dashboard; a sorted
  canonical `issues` list and a `ready` gate (no available provider or storage
  over quota blocks readiness). Optional `project_id` scopes jobs/storage
  (unknown → shared 404 `project_not_found`, malformed → shared 422
  `validation_error`); the request-id header is on every response
- **Workspace overview:** `GET /workspace/overview?project_id=&recent_limit=` —
  authoritative command-center snapshot combining the `/dashboard`,
  `/workspace/health` and `/activity` projections into one call (no second index,
  the views cannot drift): whole-scope entity counts (projects, live assets,
  conversations, jobs, comments and enabled extensions), the full readiness
  block and a bounded newest-first `recent_activity` page. Counts/health always
  describe the whole requested scope and are never bounded by `recent_limit`;
  extension trust stays workspace-wide. An optional `project_id` narrows the
  scoped counts, health and activity (unknown → shared 404 `project_not_found`,
  malformed id/out-of-range `recent_limit` → shared 422 `validation_error`);
  the request-id header is on every response
- **Workspace project board:** `GET /workspace/projects?status=&limit=` —
  authoritative newest-first page of per-project snapshots, each reusing the
  `/projects/{id}/overview` counts/lifecycle and the `/workspace/health`
  readiness signal (no second index; the board cannot drift from those views);
  `total` and the zero-filled `by_lifecycle` breakdown describe the whole
  filtered scope before the bounded `limit` page; optional `status`
  (`active`/`archived`) filter, with the shared 422 `validation_error` envelope
  for an invalid status or out-of-range limit and the request-id header on
  every response
- **Workspace asset board:** `GET /workspace/assets?type=&status=&project_id=&limit=`
  — authoritative newest-first page of per-asset snapshots, each reusing the
  `/assets/{id}/overview` identity/counts/published derivation (no second index;
  the board cannot drift from that view); soft-deleted assets are excluded,
  `total` and the zero-filled `by_type`/`by_status` breakdowns describe the whole
  filtered scope before the bounded `limit` page, and optional `type`/`status`/
  `project_id` filters narrow it (unknown project → shared 404 `project_not_found`,
  invalid filter or out-of-range limit → shared 422 `validation_error`) with the
  request-id header on every response
- **Workspace job board:** `GET /workspace/jobs?status=&project_id=&limit=` —
  authoritative newest-first page of per-job snapshots, each reusing the
  `/jobs/{id}/overview` identity/lifecycle/counts derivation (no second index;
  the board cannot drift from that view); `total` and the zero-filled `by_status`
  breakdown describe the whole filtered scope before the bounded `limit` page,
  and optional `status`/`project_id` filters narrow it (unknown project → shared
  404 `project_not_found`, invalid status or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace conversation board:** `GET /workspace/conversations?role=&project_id=&limit=`
  — authoritative newest-first page of per-conversation snapshots, each reusing
  the `/conversations/{id}/overview` identity/message-counts/last-message
  derivation (no second index; the board cannot drift from that view); `total`
  and the zero-filled `by_role` breakdown (conversations bucketed by their latest
  message role) describe the whole filtered scope before the bounded `limit`
  page, and optional `role`/`project_id` filters narrow it (unknown project →
  shared 404 `project_not_found`, invalid role or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace comment board:** `GET /workspace/comments?reference=&project_id=&limit=`
  — authoritative newest-first page of per-comment snapshots, each reusing the
  `/comments/{id}/overview` identity/context/activity derivation (no second index;
  the board cannot drift from that view); `total` and the zero-filled
  `by_reference` breakdown (comments bucketed by asset/project reference)
  describe the whole filtered scope before the bounded `limit` page, and optional
  `reference`/`project_id` filters narrow it (unknown project → shared 404
  `project_not_found`, invalid reference or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace upload board:** `GET /workspace/uploads?status=&project_id=&limit=`
  — authoritative newest-first page of per-ticket snapshots, each reusing the
  `/uploads/{id}/overview` identity/lifecycle/byte-accounting/counts derivation
  (no second index; the board cannot drift from that view); `total` and the
  zero-filled `by_status` breakdown describe the whole filtered scope before the
  bounded `limit` page, and optional `status`/`project_id` filters narrow it
  (unknown project → shared 404 `project_not_found`, invalid status or
  out-of-range limit → shared 422 `validation_error`) with the request-id header
  on every response
- **Workspace publish board:** `GET /workspace/publishes?type=&project_id=&limit=`
  — authoritative newest-first page of per-publication snapshots, each reusing the
  `/publishes/{asset_id}/overview` identity/context/counts derivation (no second
  index; the board cannot drift from that view); `total` and the zero-filled
  `by_type` breakdown describe the whole filtered scope before the bounded `limit`
  page, and optional `type`/`project_id` filters narrow it (unknown project →
  shared 404 `project_not_found`, invalid type or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace event board:** `GET /workspace/events?type=&project_id=&limit=`
  — authoritative newest-first page of per-event snapshots, each reusing the
  `/jobs/{job_id}/events/{seq}/overview` identity/context/counts derivation
  (no second index; the board cannot drift from that view); `total` and the
  zero-filled `by_type` breakdown describe the whole filtered scope before the
  bounded `limit` page, and optional `type`/`project_id` filters narrow it
  (unknown project → shared 404 `project_not_found`, invalid type or
  out-of-range limit → shared 422 `validation_error`) with the request-id header
  on every response
- **Workspace version board:** `GET /workspace/versions?project_id=&limit=`
  — authoritative newest-first page of per-version snapshots, each reusing the
  `/assets/{asset_id}/versions/{version}/overview` identity/context/counts
  derivation (no second index; the board cannot drift from that view); `total`
  and the ascending `by_version` breakdown describe the whole filtered scope
  before the bounded `limit` page, versions of soft-deleted/unknown assets are
  excluded (matching `/versions/feed` and `/versions/stats`), and an optional
  `project_id` filter narrows it (unknown project → shared 404
  `project_not_found`, malformed id or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace lineage board:** `GET /workspace/lineage?project_id=&limit=`
  — authoritative newest-first page of per-relationship snapshots, each reusing
  the `/lineage/{relationship_id}/overview` endpoints/context/counts derivation
  (no second index; the board cannot drift from that view); `total` and the
  zero-filled `by_type` breakdown describe the whole filtered scope before the
  bounded `limit` page, links from soft-deleted/unknown source assets are excluded
  (matching `/lineage/feed` and `/lineage/stats`), and an optional `project_id`
  filter narrows it (unknown project → shared 404 `project_not_found`, malformed
  id or out-of-range limit → shared 422 `validation_error`) with the request-id
  header on every response
- **Workspace activity board:** `GET /workspace/activity?kind=&project_id=&limit=`
  — authoritative newest-first page of per-event activity snapshots, each reusing
  the `/activity/{event_id}/overview` identity/context/counts derivation (no second
  index; the board cannot drift from that view); `total` and the zero-filled
  `by_kind` breakdown describe the whole filtered scope before the bounded `limit`
  page, and optional `kind`/`project_id` filters narrow it (unknown project →
  shared 404 `project_not_found`, invalid kind or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace message board:** `GET /workspace/messages?role=&project_id=&limit=`
  — authoritative newest-first page of per-message snapshots, each reusing the
  `/conversations/{conversation_id}/messages/{message_id}/overview`
  identity/context/counts derivation (no second index; the board cannot drift from
  that view); `total` and the zero-filled `by_role` breakdown describe the whole
  filtered scope before the bounded `limit` page, messages with a missing parent
  conversation are excluded (matching `/messages/feed` and `/messages/stats`), and
  optional `role`/`project_id` filters narrow it (unknown project → shared 404
  `project_not_found`, invalid role or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace retry board:** `GET /workspace/retries?status=&project_id=&limit=`
  — authoritative newest-first page of per-retried-job snapshots, each reusing the
  `/retries/{job_id}/overview` identity/context/counts derivation (no second
  index; the board cannot drift from that view); `total` and the zero-filled
  `by_status` breakdown describe the whole filtered scope before the bounded
  `limit` page, orphan ledger entries are excluded (matching `/retries/feed` and
  `/retries/stats`), and optional `status`/`project_id` filters narrow it (unknown
  project → shared 404 `project_not_found`, invalid status or out-of-range limit
  → shared 422 `validation_error`) with the request-id header on every response
- **Workspace extension board:** `GET /workspace/extensions?type=&status=&limit=`
  — authoritative newest-first page of per-extension snapshots, each reusing the
  `/extensions/{extension_id}/overview` identity/trust/counts derivation (no second
  index; the board cannot drift from that view); `total` and the zero-filled
  `by_status`/`by_type` breakdowns describe the whole filtered scope before the
  bounded `limit` page, installations without a recorded install time are excluded
  (matching `/extensions/feed`), and optional `type`/`status` filters narrow it
  (invalid type/status or out-of-range limit → shared 422 `validation_error`) with
  the request-id header on every response
- **Workspace provider board:** `GET /workspace/providers?location=&status=&limit=`
  — authoritative deterministic page of per-provider snapshots, each reusing the
  `/providers/{provider_id}/overview` identity/operation/counts derivation (no
  second index; the board cannot drift from that view); `total` and the zero-filled
  `by_status`/`by_location` breakdowns describe the whole filtered scope before the
  bounded `limit` page (rows follow the `/providers/feed` ascending `(name,
  provider_id)` order), and optional `location`/`status` filters narrow it (invalid
  filter or out-of-range limit → shared 422 `validation_error`) with the request-id
  header on every response
- **Workspace capability board:** `GET /workspace/capabilities?location=&status=&limit=`
  — authoritative deterministic page of per-capability snapshots, each reusing the
  `/capabilities/{operation_id}/overview` catalog-binding/provider-id/counts
  derivation (no second index; the board cannot drift from that view); rows follow
  the `/capabilities/feed` ascending `operation_id` order, `total` counts every
  capability in scope before the bounded `limit` page and the zero-filled
  `by_status`/`by_location` breakdowns reuse `/capabilities/stats` (an optional
  `location`/`status` narrows only those breakdowns; rows and total stay unfiltered
  → invalid filter or out-of-range limit → shared 422 `validation_error`) with the
  request-id header on every response
- **Workspace operation board:** `GET /workspace/operations?streaming=&provider_id=&limit=`
  — authoritative deterministic page of per-operation snapshots, each reusing the
  `/operations/{operation_id}/overview` catalog-identity/shape/binding/counts
  derivation (no second index; the board cannot drift from that view); rows follow
  the `/operations/feed` ascending `(title, operation_id)` order, `total` counts
  every catalog operation in the filtered scope before the bounded `limit` page and
  the zero-filled `by_output_type`/`by_input_type` breakdowns reuse `/operations/stats`
  (an optional `streaming`/`provider_id` narrows rows, total and breakdowns together →
  invalid filter or out-of-range limit → shared 422 `validation_error`) with the
  request-id header on every response
- **Workspace pipeline board:** `GET /workspace/pipelines?project_id=&limit=` —
  authoritative deterministic page of per-chain snapshots, each reusing the
  `/pipelines/{chain_id}/overview` identity/counts derivation (no second index;
  the board cannot drift from that view); rows follow the `/pipelines/feed`
  newest-first `(created_at, chain_id)` order, `total` counts every chain in the
  filtered scope before the bounded `limit` page and the `by_kind`/`by_project`
  breakdowns reuse `/pipelines/stats` (an optional `project_id` narrows rows,
  total and breakdowns together → unknown project → shared 404
  `project_not_found`, malformed id or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace tag board:** `GET /workspace/tags?project_id=&limit=` — authoritative
  deterministic page of per-tag snapshots, each reusing the
  `/tags/{tag}/overview` count derivation (no second index; the board cannot
  drift from that view); rows follow the `/tags/feed` newest-first
  `(newest_asset_at, tag)` order, `total` counts every tag before the bounded
  `limit` page and the `by_project` breakdown reuses `/tags/stats` (an optional
  `project_id` narrows only that breakdown → unknown project → shared 404
  `project_not_found`, malformed id or out-of-range limit → shared 422
  `validation_error`) with the request-id header on every response
- **Workspace user board:** `GET /workspace/users?org_id=&limit=` — authoritative
  deterministic page of per-account snapshots, each reusing the
  `/users/{user_id}/overview` identity/counts/memberships derivation (no second
  index; the board cannot drift from that view); rows follow the `/users/feed`
  newest-first `(created_at, user_id)` order, `total` counts every account before
  the bounded `limit` page and the zero-filled `by_role` breakdown reuses
  `/users/stats` (an optional `org_id` narrows only that breakdown, matching that
  endpoint → malformed id or out-of-range limit → shared 422 `validation_error`)
  with the request-id header on every response
- **Workspace organization board:** `GET /workspace/organizations?org_id=&limit=` —
  authoritative deterministic page of per-organization snapshots, each reusing
  the `/orgs/{org_id}/overview` identity/counts/role derivation (no second index;
  the board cannot drift from that view); rows follow the `/orgs/feed`
  newest-first `(created_at, org_id)` order, `total` counts every organization
  before the bounded `limit` page and the zero-filled `by_role` breakdown reuses
  `/orgs/stats` (an optional `org_id` narrows only that breakdown, matching that
  endpoint → malformed id or out-of-range limit → shared 422 `validation_error`)
  with the request-id header on every response
- **Workspace membership board:** `GET /workspace/memberships?org_id=&role=&limit=` —
  authoritative deterministic page of per-membership snapshots, each carrying
  joined org/user identity and whole-scope activity counts reused from the
  `/orgs/{org_id}/members/{user_id}/overview` derivation (no second index; orphan
  memberships keep a fallback identity with zero counts); rows follow the
  `/memberships/feed` newest-first `(joined_at, org_id, user_id)` order, `total`
  counts every membership in scope before the bounded `limit` page and the
  zero-filled `by_role`/`by_organization` breakdowns reuse `/memberships/stats`
  (optional `org_id`/`role` narrow rows, total and breakdowns together →
  unknown-but-valid org → zero-filled 200, malformed id/invalid role/out-of-range
  limit → shared 422 `validation_error`) with the request-id header on every
  response
- **Workspace search board:** `GET /workspace/search?project_id=&kind=&limit=` —
  authoritative deterministic page of per-document snapshots, each carrying
  joined project context and the project-scoped count block reused from the
  `/search/{kind}/{document_id}/overview` derivation (no second index; the board
  cannot drift from that view); rows follow the `/search/feed` newest-first
  `(updated_at, kind, id)` order, `total` counts every document in scope before
  the bounded `limit` page and the zero-filled `by_kind` breakdown reuses
  `/search/stats` (optional `project_id` narrows rows, total and breakdown
  together; optional `kind` narrows rows and total only → unknown project →
  shared 404 `project_not_found`, malformed id/invalid kind/out-of-range limit →
  shared 422 `validation_error`) with the request-id header on every response
- **Workspace collaboration board:** `GET /workspace/collaboration?project_id=&signal=&limit=` —
  authoritative deterministic page of per-signal snapshots, each carrying joined
  project context and the project-scoped count block reused from the
  `/collaboration/{signal_key}/overview` derivation (no second index; the board
  cannot drift from that view); rows follow the `/collaboration/feed` newest-first
  `(occurred_at, signal_id, signal, project_id)` order, `total` counts every signal
  in scope before the bounded `limit` page and the zero-filled `by_state`
  breakdown reuses `/collaboration/stats` (optional `project_id` narrows rows,
  total and breakdown together; optional `signal` narrows rows and total only →
  unknown project → shared 404 `project_not_found`, malformed id/invalid
  signal/out-of-range limit → shared 422 `validation_error`) with the request-id
  header on every response
- **Workspace timeline board:** `GET /workspace/timeline?project_id=&kind=&limit=` —
  authoritative deterministic page of per-entry snapshots, each carrying joined
  project context and the project-scoped count block reused from the
  `/timeline/{entry_key}/overview` derivation (no second index; the board cannot
  drift from that view); rows follow the `/timeline` newest-first
  `(occurred_at, kind, id)` order, `total` counts every entry in scope before the
  bounded `limit` page and the zero-filled `by_kind` breakdown reuses
  `/timeline/stats` (optional `project_id` narrows rows, total and breakdown
  together; optional `kind` narrows rows and total only → unknown project → shared
  404 `project_not_found`, malformed id/invalid kind/out-of-range limit → shared
  422 `validation_error`) with the request-id header on every response
- **Workspace orchestration board:** `GET /workspace/orchestration?project_id=&kind=&limit=` —
  authoritative deterministic page of per-plan/run snapshots, each carrying the
  whole-entry count block reused from that entry's `/orchestration/plans/{id}/overview`
  or `/orchestration/runs/{id}/overview` derivation (no second index; the board cannot
  drift from those views); rows follow the `/orchestration/feed` newest-first
  `(created_at, kind, id)` order, `total` counts every entry in scope before the
  bounded `limit` page and the zero-filled `by_stage` breakdown reuses
  `/orchestration/stats` (optional `project_id` narrows rows and total together;
  optional `kind` narrows rows and total only → unknown project → shared 404
  `project_not_found`, malformed id/invalid kind/out-of-range limit → shared
  422 `validation_error`) with the request-id header on every response
- **Workspace calendar:** `GET /workspace/calendar?domain=&project_id=&days=` —
  authoritative cross-domain daily-activity heatmap aggregating every canonical
  per-domain `/{domain}/calendar` derivation (no second index; active days only,
  newest-first ISO-date order); each day carries a zero-filled `by_domain`
  breakdown, `total` counts distinct active days and `total_events` the recorded
  events, both before the `days` page; an optional `domain` narrows to one
  calendar, an optional `project_id` validates the project and scopes only the
  project-aware calendars (unknown → shared 404 `project_not_found`), and a
  malformed id/domain or out-of-range `days` → shared 422 `validation_error`,
  with the request-id header on every response
- **Workspace stats rollup:** `GET /workspace/stats?domain=&project_id=` —
  authoritative cross-domain headline-count rollup reusing every canonical
  per-domain `/{domain}/stats` derivation (no second index); zero-filled
  `by_domain` over the canonical domain order and a whole-scope `total`; an
  optional `domain` narrows to one domain, an optional `project_id` validates the
  project and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace domain directory:** `GET /workspace/domains?domain=&project_id=` —
  authoritative per-domain size/activity directory reusing every canonical
  per-domain `/{domain}/stats` and `/{domain}/calendar` derivation (no second
  index); each bucket carries `records` (verbatim from that domain's stats
  headline) and `active_days` (its calendar total), zero-filled over the canonical
  domain order with three whole-scope totals; an optional `domain` narrows to one
  domain, an optional `project_id` validates the project and scopes only the
  project-aware derivations (unknown → shared 404 `project_not_found`), and a
  malformed id/domain → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace feed directory:** `GET /workspace/feeds?domain=&project_id=` —
  authoritative per-domain feed-size/recency directory reusing every canonical
  per-domain `/{domain}/feed` and `/{domain}/calendar` derivation (no second
  index); each bucket carries `total` (verbatim from that domain's feed whole-scope
  count) and `newest_day` (its calendar's newest active day, `null` when empty),
  zero-filled over the canonical domain order with whole-scope `total_items` and
  `latest_day`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware derivations
  (unknown → shared 404 `project_not_found`), and a malformed id/domain → shared
  422 `validation_error`, with the request-id header on every response
- **Workspace peak directory:** `GET /workspace/peaks?domain=&project_id=` —
  authoritative per-domain calendar-peak directory reusing every canonical
  `/{domain}/calendar` derivation (no second index); each bucket carries `peak_day`
  (that domain's busiest active day, `null` when empty) and `peak_count` (that day's
  record count), zero-filled over the canonical domain order with whole-scope
  `total_peak_records` (sum of per-domain peaks) and `busiest_day` (the date of the
  highest single-domain peak); an optional `domain` narrows to one domain, an
  optional `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed id/domain
  → shared 422 `validation_error`, with the request-id header on every response
- **Workspace trend directory:** `GET /workspace/trends?domain=&project_id=&window=` —
  authoritative per-domain recent-vs-prior activity directory reusing every canonical
  `/{domain}/calendar` derivation (no second index); each bucket carries `recent_count`
  and `prior_count` from two bounded windows (default 30 days each, `window` 1..90), a
  `trend` direction (`inactive`/`new`/`up`/`down`/`flat`) and a `change_percent`, zero-
  filled over the canonical domain order with whole-scope `total_recent`, `total_prior`
  and `trending_up`; an optional `domain` narrows to one domain, an optional `project_id`
  validates the project and scopes only the project-aware derivations (unknown → shared
  404 `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace streak directory:** `GET /workspace/streaks?domain=&project_id=&window=` —
  authoritative per-domain activity-consistency directory reusing every canonical
  `/{domain}/calendar` active-day derivation (no second index); each bucket carries
  `current_streak` (consecutive active days ending today), `longest_streak`,
  `active_days` and a `tone` (`inactive`/`emerging`/`consistent`/`strong`), bounded
  by a trailing `window` (default 90 days, 1..365), zero-filled over the canonical
  domain order with whole-scope `active_domains` and `longest_streak`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace weekday directory:** `GET /workspace/weekdays?domain=&project_id=&window=` —
  authoritative per-domain activity weekday-profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a Monday-first `by_weekday` record-count distribution, a
  `peak_weekday` (`null` when empty) and `active_days`, bounded by a trailing
  `window` (default 90 days, 1..365), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_weekday`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace month directory:** `GET /workspace/months?domain=&project_id=&window=` —
  authoritative per-domain activity month-profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a January-first `by_month` record-count distribution, a
  `peak_month` (`null` when empty) and `active_months`, bounded by a trailing
  `window` (default 365 days, 1..1095), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_month`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace quarter directory:** `GET /workspace/quarters?domain=&project_id=&window=` —
  authoritative per-domain activity quarter-profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a calendar-quarter (Q1..Q4) `by_quarter` record-count
  distribution, a `peak_quarter` (`null` when empty) and `active_quarters`,
  bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
  the canonical domain order with whole-scope `total_records` and
  `busiest_quarter`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed
  id/domain/window → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace year directory:** `GET /workspace/years?domain=&project_id=&window=` —
  authoritative per-domain activity year-profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries four stable relative-year buckets (`y0` = the year of
  `generated_at`, `y1` the year before it, through `y3`) with a `by_year`
  record-count distribution, a `peak_year` (`null` when empty) and
  `active_years`, bounded by a trailing `window` (default 365 days, 1..1095 — a
  range that spans at most four calendar years), zero-filled over the canonical
  domain order with whole-scope `total_records` and `busiest_year`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace month-day directory:** `GET /workspace/month-days?domain=&project_id=&window=` —
  authoritative per-domain activity day-of-month profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a 1..31 (`d01`..`d31`) `by_day` record-count distribution, a
  `peak_day` (`null` when empty) and `active_days`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_day`; an optional `domain` narrows to
  one domain, an optional `project_id` validates the project and scopes only the
  project-aware derivations (unknown → shared 404 `project_not_found`), and a
  malformed id/domain/window → shared 422 `validation_error`, with the request-id
  header on every response
- **Workspace year-day directory:** `GET /workspace/year-days?domain=&project_id=&window=` —
  authoritative per-domain activity day-of-year profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a 1..366 (`d001`..`d366`, leap-day aware) `by_day` record-count
  distribution, a `peak_day` (`null` when empty) and `active_days`, bounded by a
  trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
  domain order with whole-scope `total_records` and `busiest_day`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace week directory:** `GET /workspace/weeks?domain=&project_id=&window=` —
  authoritative per-domain activity ISO week-of-year profile directory reusing
  every canonical `/{domain}/calendar` active-day derivation (no second index);
  each bucket carries a 1..53 (`w01`..`w53`, year-boundary aware) `by_week`
  record-count distribution, a `peak_week` (`null` when empty) and `active_weeks`,
  bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over the
  canonical domain order with whole-scope `total_records` and `busiest_week`; an
  optional `domain` narrows to one domain, an optional `project_id` validates the
  project and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace month-week directory:** `GET /workspace/month-weeks?domain=&project_id=&window=` —
  authoritative per-domain activity week-of-month profile directory reusing
  every canonical `/{domain}/calendar` active-day derivation (no second index);
  each bucket carries a 1..5 (`wk1`..`wk5`, days 1-7/8-14/15-21/22-28/29-31)
  `by_week` record-count distribution, a `peak_week` (`null` when empty) and
  `active_weeks`, bounded by a trailing `window` (default 365 days, 1..1095),
  zero-filled over the canonical domain order with whole-scope `total_records`
  and `busiest_week`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed
  id/domain/window → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace half-year directory:** `GET /workspace/half-years?domain=&project_id=&window=` —
  authoritative per-domain activity half-year profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a 1..2 (`h1` = January-June, `h2` = July-December) `by_half`
  record-count distribution, a `peak_half` (`null` when empty) and
  `active_halves`, bounded by a trailing `window` (default 365 days, 1..1095),
  zero-filled over the canonical domain order with whole-scope `total_records`
  and `busiest_half`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed
  id/domain/window → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace season directory:** `GET /workspace/seasons?domain=&project_id=&window=` —
  authoritative per-domain activity season profile directory reusing every
  canonical `/{domain}/calendar` active-day derivation (no second index); each
  bucket carries a 4-value (`spring` = March-May, `summer` = June-August,
  `autumn` = September-November, `winter` = December-February) `by_season`
  record-count distribution, a `peak_season` (`null` when empty) and
  `active_seasons`, bounded by a trailing `window` (default 365 days, 1..1095),
  zero-filled over the canonical domain order with whole-scope `total_records`
  and `busiest_season`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed
  id/domain/window → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace day-type directory:** `GET /workspace/day-types?domain=&project_id=&window=` —
  authoritative per-domain weekday/weekend activity profile directory reusing
  every canonical `/{domain}/calendar` active-day derivation (no second index);
  each bucket carries a 2-value (`weekday` = Monday-Friday, `weekend` =
  Saturday-Sunday) `by_day_type` record-count distribution, a `peak_day_type`
  (`null` when empty) and `active_day_types`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_day_type`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace hour-of-day directory:** `GET /workspace/hours?domain=&project_id=&window=` —
  authoritative per-domain UTC hour-of-day activity profile derived from the
  canonical `/{domain}/feed` record timestamps (no second index); each bucket
  carries a 24-value (`0`..`23`) `by_hour` record-count distribution, a
  `peak_hour` (`null` when empty, lowest hour wins ties) and `active_hours`,
  bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
  the canonical domain order with whole-scope `total_records` and `busiest_hour`;
  an optional `domain` narrows to one domain, an optional `project_id` validates
  the project and scopes only the project-aware derivations (unknown → shared
  404 `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace day-part directory:** `GET /workspace/day-parts?domain=&project_id=&window=` —
  authoritative per-domain UTC day-part activity profile derived from the same
  canonical `/{domain}/feed` record timestamps (no second index); each bucket
  carries a 4-value (`night` 00-05, `morning` 06-11, `afternoon` 12-17,
  `evening` 18-23) `by_part` record-count distribution, a `peak_part` (`null`
  when empty, night-first tie-break) and `active_parts`, bounded by a trailing
  `window` (default 365 days, 1..1095), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_part`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace minute-of-hour directory:** `GET /workspace/minutes?domain=&project_id=&window=` —
  authoritative per-domain UTC minute-of-hour activity profile derived from the
  same canonical `/{domain}/feed` record timestamps (no second index); each
  bucket carries a 60-value (`0`..`59`) `by_minute` record-count distribution, a
  `peak_minute` (`null` when empty, lowest minute wins ties) and `active_minutes`,
  bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
  the canonical domain order with whole-scope `total_records` and
  `busiest_minute`; an optional `domain` narrows to one domain, an optional
  `project_id` validates the project and scopes only the project-aware
  derivations (unknown → shared 404 `project_not_found`), and a malformed
  id/domain/window → shared 422 `validation_error`, with the request-id header
  on every response
- **Workspace week-hour heatmap directory:** `GET /workspace/week-hours?domain=&project_id=&window=` —
  authoritative per-domain Monday-first weekday × UTC-hour activity heatmap
  derived from the same canonical `/{domain}/feed` record timestamps (no second
  index); each domain carries a 168-value (`mon`..`sun` × `0`..`23`)
  `by_week_hour` record-count distribution, a `peak_week_hour` (`null` when
  empty, lowest-cell-first ties) and `active_cells`, bounded by a trailing
  `window` (default 365 days, 1..1095), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_week_hour`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace month-hour heatmap directory:** `GET /workspace/month-hours?domain=&project_id=&window=` —
  authoritative per-domain January-first month × UTC-hour activity heatmap
  derived from the same canonical `/{domain}/feed` record timestamps (no second
  index); each domain carries a 288-value (`jan`..`dec` × `0`..`23`)
  `by_month_hour` record-count distribution, a `peak_month_hour` (`null` when
  empty, lowest-cell-first ties) and `active_cells`, bounded by a trailing
  `window` (default 365 days, 1..1095), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_month_hour`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace quarter-hour heatmap directory:** `GET /workspace/quarter-hours?domain=&project_id=&window=` —
  authoritative per-domain calendar-quarter × UTC-hour activity heatmap derived
  from the same canonical `/{domain}/feed` record timestamps (no second index);
  each domain carries a 96-value (`q1`..`q4` × `0`..`23`) `by_quarter_hour`
  record-count distribution, a `peak_quarter_hour` (`null` when empty,
  Q1-first/lowest-hour ties) and `active_cells`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_quarter_hour`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace year-hour heatmap directory:** `GET /workspace/year-hours?domain=&project_id=&window=` —
  authoritative per-domain relative-year × UTC-hour activity heatmap derived
  from the same canonical `/{domain}/feed` record timestamps (no second index);
  each domain carries a 96-value (`y0`..`y3` × `0`..`23`) `by_year_hour`
  record-count distribution, a `peak_year_hour` (`null` when empty,
  y0-first/lowest-hour ties) and `active_cells`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_year_hour`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace month-day/hour heatmap directory:** `GET /workspace/month-day-hours?domain=&project_id=&window=` —
  authoritative per-domain day-of-month × UTC-hour activity heatmap derived
  from the same canonical `/{domain}/feed` record timestamps (no second index);
  each domain carries a 744-value (`d01`..`d31` × `0`..`23`) `by_month_day_hour`
  record-count distribution, a `peak_month_day_hour` (`null` when empty,
  d01-first/lowest-hour ties) and `active_cells`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_month_day_hour`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace ISO-week/hour heatmap directory:** `GET /workspace/year-week-hours?domain=&project_id=&window=` —
  authoritative per-domain ISO-week-of-year × UTC-hour activity heatmap derived
  from the same canonical `/{domain}/feed` record timestamps (no second index);
  each domain carries a 1272-value (`w01`..`w53` × `0`..`23`) `by_year_week_hour`
  record-count distribution, a `peak_year_week_hour` (`null` when empty,
  w01-first/lowest-hour ties) and `active_cells`, bounded by a trailing `window`
  (default 365 days, 1..1095), zero-filled over the canonical domain order with
  whole-scope `total_records` and `busiest_year_week_hour`; an optional `domain`
  narrows to one domain, an optional `project_id` validates the project and
  scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace season/hour heatmap directory:** `GET /workspace/season-hours?domain=&project_id=&window=` —
  authoritative per-domain meteorological-season × UTC-hour activity heatmap
  derived from the same canonical `/{domain}/feed` record timestamps (no second
  index; spring Mar-May, summer Jun-Aug, autumn Sep-Nov, winter Dec-Feb,
  deliberately distinct from the calendar-quarter heatmap); each domain carries
  a 96-value (`spring`..`winter` × `0`..`23`) `by_season_hour` record-count
  distribution, a `peak_season_hour` (`null` when empty, spring-first/lowest-hour
  ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
  1..1095), zero-filled over the canonical domain order with whole-scope
  `total_records` and `busiest_season_hour`; an optional `domain` narrows to one
  domain, an optional `project_id` validates the project and scopes only the
  project-aware derivations (unknown → shared 404 `project_not_found`), and a
  malformed id/domain/window → shared 422 `validation_error`, with the request-id
  header on every response
- **Workspace half-year/hour heatmap directory:** `GET /workspace/half-year-hours?domain=&project_id=&window=` —
  authoritative per-domain half-year × UTC-hour activity heatmap derived from
  the same canonical `/{domain}/feed` record timestamps (no second index; `h1`
  Jan-Jun, `h2` Jul-Dec, deliberately distinct from the calendar-quarter
  heatmap); each domain carries a 48-value (`h1`..`h2` × `0`..`23`)
  `by_half_hour` record-count distribution, a `peak_half_hour` (`null` when
  empty, h1-first/lowest-hour ties) and `active_cells`, bounded by a trailing
  `window` (default 365 days, 1..1095), zero-filled over the canonical domain
  order with whole-scope `total_records` and `busiest_half_hour`; an optional
  `domain` narrows to one domain, an optional `project_id` validates the project
  and scopes only the project-aware derivations (unknown → shared 404
  `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace day-of-year/hour heatmap directory:** `GET /workspace/year-day-hours?domain=&project_id=&window=` —
  authoritative per-domain day-of-year × UTC-hour activity heatmap derived from
  the same canonical `/{domain}/feed` record timestamps (no second index;
  `d001`..`d366`, leap-day aware via `tm_yday`, so `d366` only fills on a leap
  day); each domain carries an 8784-value (`d001`..`d366` × `0`..`23`)
  `by_year_day_hour` record-count distribution, a `peak_year_day_hour` (`null`
  when empty, d001-first/lowest-hour ties) and `active_cells`, bounded by a
  trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
  domain order with whole-scope `total_records` and `busiest_year_day_hour`; an
  optional `domain` narrows to one domain, an optional `project_id` validates
  the project and scopes only the project-aware derivations (unknown → shared
  404 `project_not_found`), and a malformed id/domain/window → shared 422
  `validation_error`, with the request-id header on every response
- **Workspace day-type/hour heatmap directory:** `GET /workspace/day-type-hours?domain=&project_id=&window=` —
   authoritative per-domain weekday/weekend × UTC-hour activity heatmap derived
   from the same canonical `/{domain}/feed` record timestamps (no second index;
   the `weekday`/`weekend` vocabulary is shared with the day-type profile
   directory); each domain carries a 48-value (`weekday`/`weekend` × `0`..`23`)
   `by_day_type_hour` record-count distribution, a `peak_day_type_hour` (`null`
   when empty, weekday-first/lowest-hour ties) and `active_cells`, bounded by a
   trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
   domain order with whole-scope `total_records` and `busiest_day_type_hour`; an
   optional `domain` narrows to one domain, an optional `project_id` validates
   the project and scopes only the project-aware derivations (unknown → shared
   404 `project_not_found`), and a malformed id/domain/window → shared 422
   `validation_error`, with the request-id header on every response
- **Workspace day-part/hour heatmap directory:** `GET /workspace/day-part-hours?domain=&project_id=&window=` —
   authoritative per-domain 6-hour day-part (night/morning/afternoon/evening) ×
   UTC-hour activity heatmap derived from the same canonical `/{domain}/feed`
   record timestamps (no second index; the part vocabulary is shared with the
   day-part profile directory); each domain carries a 96-value
   (`night`/`morning`/`afternoon`/`evening` × `0`..`23`) `by_day_part_hour`
   record-count distribution, a `peak_day_part_hour` (`null` when empty,
   night-first/lowest-hour ties) and `active_cells`, bounded by a trailing
   `window` (default 365 days, 1..1095), zero-filled over the canonical
   domain order with whole-scope `total_records` and `busiest_day_part_hour`; an
   optional `domain` narrows to one domain, an optional `project_id` validates
   the project and scopes only the project-aware derivations (unknown → shared
   404 `project_not_found`), and a malformed id/domain/window → shared 422
   `validation_error`, with the request-id header on every response
 - **Workspace weekday/day-part directory:** `GET /workspace/weekday-day-parts?domain=&project_id=&window=` —
   authoritative per-domain Monday-first weekday (mon..sun) × 6-hour day-part
   (night/morning/afternoon/evening) record-count directory derived from the same
   canonical `/{domain}/feed` record timestamps (no second index; weekday and
   part vocabularies are shared with their profile directories); each domain
   carries a 28-value `by_weekday_day_part` distribution, a
   `peak_weekday_day_part` (`null` when empty, Monday-first/night-first/lowest-cell
   ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
   1..1095), zero-filled over the canonical domain order with whole-scope
   `total_records` and `busiest_weekday_day_part`; an optional `domain` narrows to
   one domain, an optional `project_id` validates the project and scopes only the
   project-aware derivations (unknown → shared 404 `project_not_found`), and a
   malformed id/domain/window → shared 422 `validation_error`, with the request-id
   header on every response
  - **Workspace day-type/day-part directory:** `GET /workspace/day-type-day-parts?domain=&project_id=&window=` —
   authoritative per-domain weekday/weekend × 6-hour day-part record-count
   directory derived from the same canonical `/{domain}/feed` record timestamps
   (no second index; day-type and part vocabularies are shared with their profile
   directories); each domain carries an 8-value `by_day_type_day_part`
   distribution, a `peak_day_type_day_part` (`null` when empty, weekday-first/
   night-first/lowest-cell ties) and `active_cells`, bounded by a trailing
   `window` (default 365 days, 1..1095), zero-filled over the canonical domain
   order with whole-scope `total_records` and `busiest_day_type_day_part`; an
   optional `domain` narrows to one domain, an optional `project_id` validates
   the project and scopes only the project-aware derivations (unknown → shared
   404 `project_not_found`), and a malformed id/domain/window → shared 422
   `validation_error`, with the request-id header on every response
   - **Workspace day-type/weekday directory:** `GET /workspace/day-type-weekdays?domain=&project_id=&window=` —
   authoritative per-domain weekday/weekend × Monday-first weekday record-count
   directory derived from the same canonical `/{domain}/feed` record timestamps
   (no second index; day-type and weekday vocabularies are shared with their
   profile directories, completing the day-type cross-tab row); each domain
   carries a 14-value `by_day_type_weekday` distribution, a
   `peak_day_type_weekday` (`null` when empty, weekday-first/Monday-first/
   lowest-cell ties) and `active_cells`, bounded by a trailing `window`
   (default 365 days, 1..1095), zero-filled over the canonical domain order
   with whole-scope `total_records` and `busiest_day_type_weekday`; an optional
   `domain` narrows to one domain, an optional `project_id` validates the
   project and scopes only the project-aware derivations (unknown → shared
   404 `project_not_found`), and a malformed id/domain/window → shared 422
   `validation_error`, with the request-id header on every response
   - **Workspace ISO-week/weekday directory:** `GET /workspace/week-weekdays?domain=&project_id=&window=` —
   authoritative per-domain w01..w53 ISO week-of-year × Monday-first weekday
   record-count directory derived from the same canonical `/{domain}/feed`
   record timestamps (no second index; ISO-week and weekday vocabularies are
   shared with their profile directories, completing the weekday cross-tab row);
   each domain carries a 371-value `by_week_weekday` distribution, a
   `peak_week_weekday` (`null` when empty, w01-first/Monday-first/lowest-cell
   ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
   1..1095), zero-filled over the canonical domain order with whole-scope
   `total_records` and `busiest_week_weekday`; an optional `domain` narrows to
   one domain, an optional `project_id` validates the project and scopes only
   the project-aware derivations (unknown → shared 404 `project_not_found`),
   and a malformed id/domain/window → shared 422 `validation_error`, with the
   request-id header on every response
   - **Workspace minute/day-type directory:** `GET /workspace/minute-day-types?domain=&project_id=&window=` —
   authoritative per-domain 0..59 UTC minute-of-hour × weekday/weekend
   record-count directory derived from the same canonical `/{domain}/feed`
   record timestamps (no second index; minute and day-type vocabularies are
   shared with their profile directories, completing the minute cross-tab row);
   each domain carries a 120-value `by_minute_day_type` distribution, a
   `peak_minute_day_type` (`null` when empty, minute-0-first/weekday-first/lowest-cell
   ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
   1..1095), zero-filled over the canonical domain order with whole-scope
   `total_records` and `busiest_minute_day_type`; an optional `domain` narrows to
   one domain, an optional `project_id` validates the project and scopes only
   the project-aware derivations (unknown → shared 404 `project_not_found`),
   and a malformed id/domain/window → shared 422 `validation_error`, with the
   request-id header on every response
   - **Workspace ISO-week/day-type directory:** `GET /workspace/week-day-types?domain=&project_id=&window=` —
    authoritative per-domain w01..w53 ISO week-of-year × weekday/weekend
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; ISO-week and day-type vocabularies are
    shared with their profile directories, completing the ISO-week cross-tab row);
    each domain carries a 106-value `by_week_day_type` distribution, a
    `peak_week_day_type` (`null` when empty, w01-first/weekday-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_week_day_type`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only
    the project-aware derivations (unknown → shared 404 `project_not_found`),
    and a malformed id/domain/window → shared 422 `validation_error`, with the
    request-id header on every response
   - **Workspace month/day-type directory:** `GET /workspace/month-day-types?domain=&project_id=&window=` —
    authoritative per-domain January-first month (jan..dec) × weekday/weekend
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; month and day-type vocabularies are shared
    with their profile directories, completing the month cross-tab row); each
    domain carries a 24-value `by_month_day_type` distribution, a
    `peak_month_day_type` (`null` when empty, January-first/weekday-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_month_day_type`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only
    the project-aware derivations (unknown → shared 404 `project_not_found`),
    and a malformed id/domain/window → shared 422 `validation_error`, with the
    request-id header on every response
   - **Workspace quarter/day-type directory:** `GET /workspace/quarter-day-types?domain=&project_id=&window=` —
    authoritative per-domain Q1-first calendar quarter (q1..q4) × weekday/weekend
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; quarter and day-type vocabularies are shared
    with their profile directories, completing the quarter cross-tab row); each
    domain carries an 8-value `by_quarter_day_type` distribution, a
    `peak_quarter_day_type` (`null` when empty, Q1-first/weekday-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_quarter_day_type`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only
    the project-aware derivations (unknown → shared 404 `project_not_found`),
    and a malformed id/domain/window → shared 422 `validation_error`, with the
    request-id header on every response
   - **Workspace season/day-type directory:** `GET /workspace/season-day-types?domain=&project_id=&window=` —
    authoritative per-domain spring-first meteorological season (spring..winter,
    Mar-May/Jun-Aug/Sep-Nov/Dec-Feb) × weekday/weekend record-count directory
    derived from the same canonical `/{domain}/feed` record timestamps (no second
    index; season and day-type vocabularies are shared with their profile
    directories, completing the season cross-tab row); each domain carries an
    8-value `by_season_day_type` distribution, a `peak_season_day_type` (`null`
    when empty, spring-first/weekday-first/lowest-cell ties) and `active_cells`,
    bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
    the canonical domain order with whole-scope `total_records` and
    `busiest_season_day_type`; an optional `domain` narrows to one domain, an
    optional `project_id` validates the project and scopes only the project-aware
    derivations (unknown → shared 404 `project_not_found`), and a malformed
    id/domain/window → shared 422 `validation_error`, with the request-id header
    on every response
   - **Workspace half-year/day-type directory:** `GET /workspace/half-year-day-types?domain=&project_id=&window=` —
    authoritative per-domain h1-first half-year (h1 Jan-Jun, h2 Jul-Dec) ×
    weekday/weekend record-count directory derived from the same canonical
    `/{domain}/feed` record timestamps (no second index; half-year and day-type
    vocabularies are shared with their profile directories, completing the
    half-year cross-tab row); each domain carries a 4-value `by_half_day_type`
    distribution, a `peak_half_day_type` (`null` when empty, h1-first/
    weekday-first/lowest-cell ties) and `active_cells`, bounded by a trailing
    `window` (default 365 days, 1..1095), zero-filled over the canonical domain
    order with whole-scope `total_records` and `busiest_half_day_type`; an optional
    `domain` narrows to one domain, an optional `project_id` validates the project
    and scopes only the project-aware derivations (unknown → shared 404
    `project_not_found`), and a malformed id/domain/window → shared 422
    `validation_error`, with the request-id header on every response
   - **Workspace year/day-type directory:** `GET /workspace/year-day-types?domain=&project_id=&window=` —
    authoritative per-domain y0-first relative-year (y0 anchor year, y1 the year
    before, through y3) × weekday/weekend record-count directory derived from the
    same canonical `/{domain}/feed` record timestamps (no second index; relative
    year and day-type vocabularies are shared with their profile directories,
    completing the year cross-tab row); each domain carries an 8-value
    `by_year_day_type` distribution, a `peak_year_day_type` (`null` when empty,
    y0-first/weekday-first/lowest-cell ties) and `active_cells`, bounded by a
    trailing `window` (default 365 days, 1..1095, spanning at most four calendar
    years), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_year_day_type`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace day-of-month/day-type directory:** `GET /workspace/month-day-day-types?domain=&project_id=&window=` —
    authoritative per-domain 1..31 day-of-month (`d01`..`d31`) × weekday/weekend
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; day-of-month and day-type vocabularies
    are shared with their profile directories, completing the day cross-tab
    row); each domain carries a 62-value `by_day_day_type` distribution, a
    `peak_day_day_type` (`null` when empty, d01-first/weekday-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_day_day_type`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace day-of-year/day-type directory:** `GET /workspace/year-day-day-types?domain=&project_id=&window=` —
    authoritative per-domain day-of-year (`d001`..`d366`, whole-year `tm_yday`
    numbering shared with the day-of-year profile directory; `d366` only fills
    on a leap day) × weekday/weekend record-count directory derived from the same
    canonical `/{domain}/feed` record timestamps (no second index; day-of-year
    and day-type vocabularies are shared with their profile directories,
    completing the year-day cross-tab row); each domain carries a 732-value
    `by_year_day_day_type` distribution, a `peak_year_day_day_type` (`null` when
    empty, d001-first/weekday-first/lowest-cell ties) and `active_cells`, bounded
    by a trailing `window` (default 365 days, 1..1095), zero-filled over the
    canonical domain order with whole-scope `total_records` and
    `busiest_year_day_day_type`; an optional `domain` narrows to one domain, an
    optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace year/minute directory:** `GET /workspace/year-minutes?domain=&project_id=&window=` —
    authoritative per-domain y0-first relative-year (`y0`..`y3`, anchored on
    `generated_at`) × UTC minute-of-hour (`0`..`59`) record-count directory
    derived from the same canonical `/{domain}/feed` record timestamps (no
    second index; relative-year and minute vocabularies are shared with their
    profile directories, completing the minute cross-tab row alongside
    year/hour, year/day-part, year/weekday and year/day-type); each domain
    carries a 240-value `by_year_minute` distribution, a `peak_year_minute`
    (`null` when empty, y0-first/lowest-minute ties) and `active_cells`, bounded
    by a trailing `window` (default 365 days, 1..1095, spanning at most four
    calendar years), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_year_minute`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only
    the project-aware derivations (unknown → shared 404 `project_not_found`),
    and a malformed id/domain/window → shared 422 `validation_error`, with the
    request-id header on every response
   - **Workspace half-year/minute directory:** `GET /workspace/half-year-minutes?domain=&project_id=&window=` —
    authoritative per-domain h1-first half-year (`h1` Jan-Jun, `h2` Jul-Dec) ×
    UTC minute-of-hour (`0`..`59`) record-count directory derived from the same
    canonical `/{domain}/feed` record timestamps (no second index; half-year and
    minute vocabularies are shared with their profile directories, completing
    the minute cross-tab row alongside half-year/hour, half-year/day-part,
    half-year/weekday and half-year/day-type); each domain carries a 120-value
    `by_half_minute` distribution, a `peak_half_minute` (`null` when empty, h1-first/
    lowest-minute ties) and `active_cells`, bounded by a trailing `window` (default
    365 days, 1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_half_minute`; an optional `domain` narrows to one
    domain, an optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace quarter/minute directory:** `GET /workspace/quarter-minutes?domain=&project_id=&window=` —
     authoritative per-domain q1-first calendar quarter (`q1`..`q4`) × UTC
     minute-of-hour (`0`..`59`) record-count directory derived from the same
     canonical `/{domain}/feed` record timestamps (no second index; quarter and
     minute vocabularies are shared with their profile directories, completing
     the minute cross-tab row alongside quarter/hour, quarter/day-part,
     quarter/weekday and quarter/day-type); each domain carries a 240-value
     `by_quarter_minute` distribution, a `peak_quarter_minute` (`null` when empty,
     q1-first/lowest-minute ties) and `active_cells`, bounded by a trailing `window`
     (default 365 days, 1..1095), zero-filled over the canonical domain order with
     whole-scope `total_records` and `busiest_quarter_minute`; an optional `domain`
     narrows to one domain, an optional `project_id` validates the project and
     scopes only the project-aware derivations (unknown → shared 404
     `project_not_found`), and a malformed id/domain/window → shared 422
     `validation_error`, with the request-id header on every response
   - **Workspace season/minute directory:** `GET /workspace/season-minutes?domain=&project_id=&window=` —
     authoritative per-domain spring-first meteorological season
     (`spring`/`summer`/`autumn`/`winter`, whole-month boundaries) × UTC
     minute-of-hour (`0`..`59`) record-count directory derived from the same
     canonical `/{domain}/feed` record timestamps (no second index; season and
     minute vocabularies are shared with their profile directories, completing
     the minute cross-tab row alongside season/hour, season/day-part,
     season/weekday and season/day-type); each domain carries a 240-value
     `by_season_minute` distribution, a `peak_season_minute` (`null` when empty,
     spring-first/lowest-minute ties) and `active_cells`, bounded by a trailing
     `window` (default 365 days, 1..1095), zero-filled over the canonical domain
     order with whole-scope `total_records` and `busiest_season_minute`; an
     optional `domain` narrows to one domain, an optional `project_id` validates
     the project and scopes only the project-aware derivations (unknown → shared
     404 `project_not_found`), and a malformed id/domain/window → shared 422
     `validation_error`, with the request-id header on every response
   - **Workspace month/minute directory:** `GET /workspace/month-minutes?domain=&project_id=&window=` —
     authoritative per-domain January-first month (`jan`..`dec`) × UTC
     minute-of-hour (`0`..`59`) record-count directory derived from the same
     canonical `/{domain}/feed` record timestamps (no second index; month and
     minute vocabularies are shared with their profile directories, completing
     the minute cross-tab row alongside month/hour, month/day-part,
     month/weekday, month/day-type and month/week); each domain carries a
     720-value `by_month_minute` distribution, a `peak_month_minute` (`null`
     when empty, January-first/lowest-minute ties) and `active_cells`, bounded
     by a trailing `window` (default 365 days, 1..1095), zero-filled over the
     canonical domain order with whole-scope `total_records` and
     `busiest_month_minute`; an optional `domain` narrows to one domain, an
     optional `project_id` validates the project and scopes only the
     project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
   - **Workspace ISO-week/minute directory:** `GET /workspace/iso-week-minutes?domain=&project_id=&window=` —
     authoritative per-domain ISO week-of-year (`w01`..`w53`) × UTC
     minute-of-hour (`0`..`59`) record-count directory derived from the same
     canonical `/{domain}/feed` record timestamps (no second index; ISO-week and
     minute vocabularies are shared with their profile directories, completing
     the minute cross-tab row alongside year/half-year/season/quarter/month/
     minute); each domain carries a 3180-value `by_week_minute` distribution, a
     `peak_week_minute` (`null` when empty, w01-first/lowest-minute ties) and
     `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
     zero-filled over the canonical domain order with whole-scope `total_records`
     and `busiest_week_minute`; an optional `domain` narrows to one domain, an
     optional `project_id` validates the project and scopes only the
     project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
   - **Workspace ISO-week/hour directory:** `GET /workspace/iso-week-hours?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × UTC
      hour-of-day (`0`..`23`) record-count directory derived from the same
      canonical `/{domain}/feed` record timestamps (no second index; ISO-week and
      hour vocabularies are shared with their profile directories, completing
      the hour cross-tab row alongside year/half-year/season/quarter/month/
      hour); each domain carries a 1272-value `by_week_hour` distribution, a
      `peak_week_hour` (`null` when empty, w01-first/lowest-hour ties) and
      `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
      zero-filled over the canonical domain order with whole-scope `total_records`
      and `busiest_week_hour`; an optional `domain` narrows to one domain, an
      optional `project_id` validates the project and scopes only the
      project-aware derivations (unknown → shared 404 `project_not_found`), and
      a malformed id/domain/window → shared 422 `validation_error`, with the
      request-id header on every response
   - **Workspace ISO-week/day-type directory:** `GET /workspace/iso-week-day-types?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) ×
      weekday/weekend record-count directory derived from the same canonical
      `/{domain}/feed` record timestamps (no second index; ISO-week and day-type
      vocabularies are shared with their profile directories, completing the
      iso-week cross-tab family); each domain carries a 106-value
      `by_week_day_type` distribution, a `peak_week_day_type` (`null` when empty,
      w01-first/weekday-first ties) and `active_cells`, bounded by a trailing
      `window` (default 365 days, 1..1095), zero-filled over the canonical domain
      order with whole-scope `total_records` and `busiest_week_day_type`; an
      optional `domain` narrows to one domain, an optional `project_id` validates
      the project and scopes only the project-aware derivations (unknown → shared
      404 `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace ISO-week/week-of-month directory:** `GET /workspace/iso-week-month-weeks?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × week-of-month
      (`wk1`..`wk5`, days 1-7, 8-14, 15-21, 22-28, 29-31) record-count directory
      derived from the same canonical `/{domain}/feed` record timestamps (no second
      index; ISO-week and week-of-month vocabularies are shared with their profile
      directories); each domain carries a 265-value `by_iso_week_month_week`
      distribution, a `peak_iso_week_month_week` (`null` when empty, w01-first/wk1-first
      ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
      1..1095), zero-filled over the canonical domain order with whole-scope
      `total_records` and `busiest_iso_week_month_week`; an optional `domain` narrows
      to one domain, an optional `project_id` validates the project and scopes only
      the project-aware derivations (unknown → shared 404 `project_not_found`), and a
      malformed id/domain/window → shared 422 `validation_error`, with the request-id
      header on every response
   - **Workspace ISO-week/month directory:** `GET /workspace/iso-week-months?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × calendar month
      (`jan`..`dec`) record-count directory derived from the same canonical
      `/{domain}/feed` record timestamps (no second index; ISO-week and month
      vocabularies are shared with their profile directories); each domain carries
      a 636-value `by_iso_week_month` distribution, a `peak_iso_week_month` (`null`
      when empty, w01-first/jan-first ties) and `active_cells`, bounded by a trailing
      `window` (default 365 days, 1..1095), zero-filled over the canonical domain
      order with whole-scope `total_records` and `busiest_iso_week_month`; an
      optional `domain` narrows to one domain, an optional `project_id` validates
      the project and scopes only the project-aware derivations (unknown → shared
      404 `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace ISO-week/quarter directory:** `GET /workspace/iso-week-quarters?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × calendar quarter
      (`q1`..`q4`) record-count directory derived from the same canonical
      `/{domain}/feed` record timestamps (no second index; ISO-week and quarter
      vocabularies are shared with their profile directories); each domain carries
      a 212-value `by_iso_week_quarter` distribution, a `peak_iso_week_quarter`
      (`null` when empty, w01-first/q1-first ties) and `active_cells`, bounded by a
      trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
      domain order with whole-scope `total_records` and `busiest_iso_week_quarter`;
      an optional `domain` narrows to one domain, an optional `project_id` validates
      the project and scopes only the project-aware derivations (unknown → shared
      404 `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace ISO-week/season directory:** `GET /workspace/iso-week-seasons?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × meteorological
      season (spring/summer/autumn/winter, whole-month boundaries distinct from
      calendar quarters) record-count directory derived from the same canonical
      `/{domain}/feed` record timestamps (no second index; ISO-week and season
      vocabularies are shared with their profile directories); each domain carries
      a 212-value `by_iso_week_season` distribution, a `peak_iso_week_season`
      (`null` when empty, w01-first/spring-first ties) and `active_cells`, bounded
      by a trailing `window` (default 365 days, 1..1095), zero-filled over the
      canonical domain order with whole-scope `total_records` and
      `busiest_iso_week_season`; an optional `domain` narrows to one domain, an
      optional `project_id` validates the project and scopes only the project-aware
      derivations (unknown → shared 404 `project_not_found`), and a malformed
      id/domain/window → shared 422 `validation_error`, with the request-id header
      on every response
   - **Workspace ISO-week/half-year directory:** `GET /workspace/iso-week-half-years?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × calendar half-year
      (`h1` Jan-Jun / `h2` Jul-Dec) record-count directory derived from the same
      canonical `/{domain}/feed` record timestamps (no second index; ISO-week and
      half-year vocabularies are shared with their profile directories); each domain
      carries a 106-value `by_iso_week_half` distribution, a `peak_iso_week_half`
      (`null` when empty, w01-first/h1-first ties) and `active_cells`, bounded by a
      trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
      domain order with whole-scope `total_records` and `busiest_iso_week_half`;
      an optional `domain` narrows to one domain, an optional `project_id` validates
      the project and scopes only the project-aware derivations (unknown → shared
      404 `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace ISO-week/day-of-month directory:** `GET /workspace/iso-week-month-days?domain=&project_id=&window=` —
      authoritative per-domain ISO week-of-year (`w01`..`w53`) × day-of-month
      (`d01`..`d31`) record-count directory derived from the same canonical
      `/{domain}/feed` record timestamps (no second index; ISO-week and
      day-of-month vocabularies are shared with their profile directories); each
      domain carries a 1643-value `by_iso_week_day` distribution, a
      `peak_iso_week_day` (`null` when empty, w01-first/d01-first ties) and
      `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
      zero-filled over the canonical domain order with whole-scope
      `total_records` and `busiest_iso_week_day`; an optional `domain` narrows
      to one domain, an optional `project_id` validates the project and scopes
      only the project-aware derivations (unknown → shared 404
      `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace week-of-month/minute directory:** `GET /workspace/month-week-minutes?domain=&project_id=&window=` —
      authoritative per-domain 1..5 week-of-month (`wk1`..`wk5`, days 1-7, 8-14,
      15-21, 22-28, 29-31) × UTC minute-of-hour (`0`..`59`) record-count
      directory derived from the same canonical `/{domain}/feed` record
      timestamps (no second index; week-of-month and minute vocabularies are
      shared with their profile directories, completing the minute cross-tab
      row); each domain carries a 300-value `by_week_minute` distribution, a
      `peak_week_minute` (`null` when empty, wk1-first/lowest-minute ties) and
      `active_cells`, bounded by a trailing `window` (default 365 days,
      1..1095), zero-filled over the canonical domain order with whole-scope
      `total_records` and `busiest_week_minute`; an optional `domain` narrows to
      one domain, an optional `project_id` validates the project and scopes only
      the project-aware derivations (unknown → shared 404 `project_not_found`),
      and a malformed id/domain/window → shared 422 `validation_error`, with the
      request-id header on every response
   - **Workspace day-of-month/minute directory:** `GET /workspace/month-day-minutes?domain=&project_id=&window=` —
      authoritative per-domain 1..31 day-of-month (`d01`..`d31`) × UTC
      minute-of-hour (`0`..`59`) record-count directory derived from the same
      canonical `/{domain}/feed` record timestamps (no second index;
      day-of-month and minute vocabularies are shared with their profile
      directories, completing the minute cross-tab row); each domain carries an
      1860-value `by_day_minute` distribution, a `peak_day_minute` (`null` when
      empty, d01-first/lowest-minute ties) and `active_cells`, bounded by a
      trailing `window` (default 365 days, 1..1095), zero-filled over the
      canonical domain order with whole-scope `total_records` and
      `busiest_day_minute`; an optional `domain` narrows to one domain, an
      optional `project_id` validates the project and scopes only the
      project-aware derivations (unknown → shared 404 `project_not_found`),
      and a malformed id/domain/window → shared 422 `validation_error`, with the
      request-id header on every response
   - **Workspace weekday/minute directory:** `GET /workspace/weekday-minutes?domain=&project_id=&window=` —
      authoritative per-domain Monday-first weekday (`mon`..`sun`) × UTC
      minute-of-hour (`0`..`59`) record-count directory derived from the same
      canonical `/{domain}/feed` record timestamps (no second index;
      weekday and minute vocabularies are shared with their profile
      directories, completing the minute cross-tab row); each domain carries a
      420-value `by_weekday_minute` distribution, a `peak_weekday_minute`
      (`null` when empty, Monday-first/lowest-minute ties) and `active_cells`,
      bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
      the canonical domain order with whole-scope `total_records` and
      `busiest_weekday_minute`; an optional `domain` narrows to one domain, an
      optional `project_id` validates the project and scopes only the
      project-aware derivations (unknown → shared 404 `project_not_found`),
      and a malformed id/domain/window → shared 422 `validation_error`, with the
      request-id header on every response
   - **Workspace day-type/minute directory:** `GET /workspace/day-type-minutes?domain=&project_id=&window=` —
      authoritative per-domain weekday/weekend × UTC minute-of-hour (`0`..`59`)
      record-count directory derived from the same canonical `/{domain}/feed`
      record timestamps (no second index; day-type and minute vocabularies are
      shared with their profile directories, completing the day-type cross-tab
      row); each domain carries a 120-value `by_day_type_minute` distribution, a
      `peak_day_type_minute` (`null` when empty, weekday-before-weekend/
      lowest-minute ties) and `active_cells`, bounded by a trailing `window`
      (default 365 days, 1..1095), zero-filled over the canonical domain order
      with whole-scope `total_records` and `busiest_day_type_minute`; an optional
      `domain` narrows to one domain, an optional `project_id` validates the
      project and scopes only the project-aware derivations (unknown → shared
      404 `project_not_found`), and a malformed id/domain/window → shared 422
      `validation_error`, with the request-id header on every response
   - **Workspace week-of-month/day-type directory:** `GET /workspace/month-week-day-types?domain=&project_id=&window=` —
    authoritative per-domain 1..5 week-of-month (`wk1`..`wk5`) × weekday/weekend
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; week-of-month and day-type vocabularies
    are shared with their profile directories, completing the week-of-month
    cross-tab row); each domain carries a 10-value `by_week_day_type`
    distribution, a `peak_week_day_type` (`null` when empty, wk1-first/
    weekday-first/lowest-cell ties) and `active_cells`, bounded by a trailing
    `window` (default 365 days, 1..1095), zero-filled over the canonical domain
    order with whole-scope `total_records` and `busiest_week_day_type`; an
    optional `domain` narrows to one domain, an optional `project_id` validates
    the project and scopes only the project-aware derivations (unknown → shared
    404 `project_not_found`), and a malformed id/domain/window → shared 422
    `validation_error`, with the request-id header on every response
   - **Workspace month/day-part directory:** `GET /workspace/month-day-parts?domain=&project_id=&window=` —
    authoritative per-domain January-first month (jan..dec) × 6-hour day-part
    (night/morning/afternoon/evening) record-count directory derived from the same
    canonical `/{domain}/feed` record timestamps (no second index; month and part
    vocabularies are shared with their profile directories); each domain carries
    a 48-value `by_month_day_part` distribution, a `peak_month_day_part` (`null`
    when empty, January-first/night-first/lowest-cell ties) and `active_cells`,
    bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
    the canonical domain order with whole-scope `total_records` and
    `busiest_month_day_part`; an optional `domain` narrows to one domain, an
    optional `project_id` validates the project and scopes only the project-aware
    derivations (unknown → shared 404 `project_not_found`), and a malformed
    id/domain/window → shared 422 `validation_error`, with the request-id header
    on every response
   - **Workspace year/day-part directory:** `GET /workspace/year-day-parts?domain=&project_id=&window=` —
    authoritative per-domain relative-year (y0..y3) × 6-hour day-part
    (night/morning/afternoon/evening) record-count directory derived from the same
    canonical `/{domain}/feed` record timestamps (no second index; year and part
    vocabularies are shared with their profile directories); each domain carries
    a 16-value `by_year_day_part` distribution, a `peak_year_day_part` (`null`
    when empty, y0-first/night-first/lowest-cell ties) and `active_cells`,
    bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
    the canonical domain order with whole-scope `total_records` and
    `busiest_year_day_part`; an optional `domain` narrows to one domain, an
    optional `project_id` validates the project and scopes only the project-aware
    derivations (unknown → shared 404 `project_not_found`), and a malformed
    id/domain/window → shared 422 `validation_error`, with the request-id header
    on every response
   - **Workspace quarter/day-part directory:** `GET /workspace/quarter-day-parts?domain=&project_id=&window=` —
    authoritative per-domain calendar-quarter (q1..q4) × 6-hour day-part
    (night/morning/afternoon/evening) record-count directory derived from the same
    canonical `/{domain}/feed` record timestamps (no second index; quarter and part
    vocabularies are shared with their profile directories); each domain carries
    a 16-value `by_quarter_day_part` distribution, a `peak_quarter_day_part` (`null`
    when empty, Q1-first/night-first/lowest-cell ties) and `active_cells`,
    bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
    the canonical domain order with whole-scope `total_records` and
    `busiest_quarter_day_part`; an optional `domain` narrows to one domain, an
    optional `project_id` validates the project and scopes only the project-aware
    derivations (unknown → shared 404 `project_not_found`), and a malformed
    id/domain/window → shared 422 `validation_error`, with the request-id header
    on every response
   - **Workspace season/day-part directory:** `GET /workspace/season-day-parts?domain=&project_id=&window=` —
    authoritative per-domain meteorological-season (spring/summer/autumn/winter,
    whole-month boundaries) × 6-hour day-part (night/morning/afternoon/evening)
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; season and part vocabularies are shared
    with their profile directories and are distinct from calendar quarters); each
    domain carries a 16-value `by_season_day_part` distribution, a
    `peak_season_day_part` (`null` when empty, spring-first/night-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_season_day_part`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace half-year/day-part directory:** `GET /workspace/half-year-day-parts?domain=&project_id=&window=` —
    authoritative per-domain half-year (h1 January-June / h2 July-December,
    whole-month boundaries) × 6-hour day-part (night/morning/afternoon/evening)
    record-count directory derived from the same canonical `/{domain}/feed`
    record timestamps (no second index; half and part vocabularies are shared
    with their profile directories and are distinct from quarters and seasons);
    each domain carries an 8-value `by_half_day_part` distribution, a
    `peak_half_day_part` (`null` when empty, h1-first/night-first/lowest-cell
    ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
    1..1095), zero-filled over the canonical domain order with whole-scope
    `total_records` and `busiest_half_day_part`; an optional `domain` narrows to
    one domain, an optional `project_id` validates the project and scopes only the
    project-aware derivations (unknown → shared 404 `project_not_found`), and a
    malformed id/domain/window → shared 422 `validation_error`, with the request-id
    header on every response
   - **Workspace ISO-week/day-part directory:** `GET /workspace/iso-week-day-parts?domain=&project_id=&window=` —
    authoritative per-domain ISO week-of-year (`w01`..`w53`; `w53` only in 53-week
    years) × 6-hour day-part (night/morning/afternoon/evening) record-count
    directory derived from the same canonical `/{domain}/feed` record timestamps
    (no second index; week and part vocabularies are shared with their profile
    and heatmap directories); each domain carries a 212-value
    `by_week_day_part` distribution, a `peak_week_day_part` (`null` when empty,
    w01-first/night-first/lowest-cell ties) and `active_cells`, bounded by a
    trailing `window` (default 365 days, 1..1095), zero-filled over the canonical
    domain order with whole-scope `total_records` and `busiest_week_day_part`;
    an optional `domain` narrows to one domain, an optional `project_id` validates
    the project and scopes only the project-aware derivations (unknown → shared
    404 `project_not_found`), and a malformed id/domain/window → shared 422
    `validation_error`, with the request-id header on every response
   - **Workspace week-of-month/day-part directory:** `GET /workspace/month-week-day-parts?domain=&project_id=&window=` —
     authoritative per-domain week-of-month (`wk1` days 1-7, `wk2` 8-14, `wk3`
     15-21, `wk4` 22-28, `wk5` 29-31 — empty in short/non-leap Februaries) ×
     6-hour day-part (night/morning/afternoon/evening) record-count directory
     derived from the same canonical `/{domain}/feed` record timestamps (no
     second index; week and part vocabularies are shared with their profile
     directories and are distinct from ISO weeks); each domain carries a
     20-value `by_week_day_part` distribution, a `peak_week_day_part` (`null`
     when empty, wk1-first/night-first/lowest-cell ties) and `active_cells`,
     bounded by a trailing `window` (default 365 days, 1..1095), zero-filled over
     the canonical domain order with whole-scope `total_records` and
     `busiest_week_day_part`; an optional `domain` narrows to one domain, an
     optional `project_id` validates the project and scopes only the
     project-aware derivations (unknown → shared 404 `project_not_found`), and a
     malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
   - **Workspace day-of-year/day-part directory:** `GET /workspace/year-day-day-parts?domain=&project_id=&window=` —
     authoritative per-domain day-of-year (`d001`..`d366`, whole-year `tm_yday`
     numbering; `d366` only fills on a leap day) × 6-hour day-part
     (night/morning/afternoon/evening) record-count directory derived from the
     same canonical `/{domain}/feed` record timestamps (no second index; day and
     part vocabularies are shared with their profile and heatmap directories);
     each domain carries a 1464-value `by_year_day_day_part` distribution, a
     `peak_year_day_day_part` (`null` when empty, d001-first/night-first/lowest-cell
     ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
     1..1095), zero-filled over the canonical domain order with whole-scope
     `total_records` and `busiest_year_day_day_part`; an optional `domain` narrows
     to one domain, an optional `project_id` validates the project and scopes only
     the project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
   - **Workspace week-of-month/hour heatmap:** `GET /workspace/month-week-hours?domain=&project_id=&window=` —
     authoritative per-domain week-of-month (`wk1` days 1-7, `wk2` 8-14, `wk3`
     15-21, `wk4` 22-28, `wk5` 29-31 — empty in short/non-leap Februaries;
     distinct from ISO weeks) × UTC hour (0..23) record-count directory derived
     from the same canonical `/{domain}/feed` record timestamps (no second index;
     week vocabulary shared with the week-of-month profile/day-part directories);
     each domain carries a 120-value `by_month_week_hour` distribution, a
     `peak_month_week_hour` (`null` when empty, wk1-first/lowest-hour/lowest-cell
     ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
     1..1095), zero-filled over the canonical domain order with whole-scope
     `total_records` and `busiest_month_week_hour`; an optional `domain` narrows
     to one domain, an optional `project_id` validates the project and scopes only
     the project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
  - **Workspace day-of-month/day-part directory:** `GET /workspace/month-day-day-parts?domain=&project_id=&window=` —
     authoritative per-domain day-of-month (`d01`..`d31`, 1..31 `tm_mday` numbering;
     shared with the day-of-month profile and hour-heatmap directories) × 6-hour
     day-part (night/morning/afternoon/evening) record-count directory derived from
     the same canonical `/{domain}/feed` record timestamps (no second index; day
     and part vocabularies are shared with their profile and heatmap directories);
     each domain carries a 124-value `by_month_day_day_part` distribution, a
     `peak_month_day_day_part` (`null` when empty, d01-first/night-first/lowest-cell
     ties) and `active_cells`, bounded by a trailing `window` (default 365 days,
     1..1095), zero-filled over the canonical domain order with whole-scope
     `total_records` and `busiest_month_day_day_part`; an optional `domain` narrows
     to one domain, an optional `project_id` validates the project and scopes only
     the project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
  - **Workspace weekday/hour heatmap:** `GET /workspace/weekday-hours?domain=&project_id=&window=` —
     authoritative per-domain Monday-first weekday (`mon`..`sun`) × UTC hour
     (0..23) record-count directory derived from the same canonical
     `/{domain}/feed` record timestamps (no second index; weekday vocabulary
     shared with the weekday profile/day-part directories); each domain carries
     a 168-value `by_weekday_hour` distribution, a `peak_weekday_hour`
     (`null` when empty, Monday-first/lowest-hour/lowest-cell ties) and
     `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
     zero-filled over the canonical domain order with whole-scope
     `total_records` and `busiest_weekday_hour`; an optional `domain` narrows
     to one domain, an optional `project_id` validates the project and scopes only
     the project-aware derivations (unknown → shared 404 `project_not_found`), and
     a malformed id/domain/window → shared 422 `validation_error`, with the
     request-id header on every response
   - **Workspace minute/day-part directory:** `GET /workspace/minute-day-parts?domain=&project_id=&window=` —
      authoritative per-domain minute (0..59) × 6-hour day-part
      (`night`/`morning`/`afternoon`/`evening`) record-count directory derived
      from the same canonical `/{domain}/feed` record timestamps (no second
      index; day-part vocabulary shared with the day-part profile and the other
      day-part cross-tab directories); each domain carries a 240-value
      `by_minute_day_part` distribution, a `peak_minute_day_part`
      (`null` when empty, minute-ascending/night-first/lowest-cell ties) and
      `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
      zero-filled over the canonical domain order with whole-scope
      `total_records` and `busiest_minute_day_part`; an optional `domain` narrows
      to one domain, an optional `project_id` validates the project and scopes only
      the project-aware derivations (unknown → shared 404 `project_not_found`), and
      a malformed id/domain/window → shared 422 `validation_error`, with the
      request-id header on every response
    - **Workspace month/weekday directory:** `GET /workspace/month-weekdays?domain=&project_id=&window=` —
       authoritative per-domain January-first month (`jan`..`dec`) × Monday-first
       weekday (`mon`..`sun`) record-count directory derived from the same
       canonical `/{domain}/feed` record timestamps (no second index; month and
       weekday vocabularies shared with their profile directories); each domain
       carries an 84-value `by_month_weekday` distribution, a
       `peak_month_weekday` (`null` when empty, lowest-cell ties) and
       `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
       zero-filled over the canonical domain order with whole-scope
       `total_records` and `busiest_month_weekday`; an optional `domain` narrows
       to one domain, an optional `project_id` validates the project and scopes only
       the project-aware derivations (unknown → shared 404 `project_not_found`), and
       a malformed id/domain/window → shared 422 `validation_error`, with the
       request-id header on every response
    - **Workspace quarter/weekday directory:** `GET /workspace/quarter-weekdays?domain=&project_id=&window=` —
       authoritative per-domain Q1-first calendar quarter (`q1`..`q4`) × Monday-first
       weekday (`mon`..`sun`) record-count directory derived from the same
       canonical `/{domain}/feed` record timestamps (no second index; quarter and
       weekday vocabularies shared with their profile directories); each domain
       carries a 28-value `by_quarter_weekday` distribution, a
       `peak_quarter_weekday` (`null` when empty, lowest-cell ties) and
       `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
       zero-filled over the canonical domain order with whole-scope
       `total_records` and `busiest_quarter_weekday`; an optional `domain` narrows
       to one domain, an optional `project_id` validates the project and scopes only
       the project-aware derivations (unknown → shared 404 `project_not_found`), and
       a malformed id/domain/window → shared 422 `validation_error`, with the
       request-id header on every response
    - **Workspace season/weekday directory:** `GET /workspace/season-weekdays?domain=&project_id=&window=` —
       authoritative per-domain spring-first meteorological season (`spring`..
       `winter`, Mar-May/Jun-Aug/Sep-Nov/Dec-Feb) × Monday-first weekday
       (`mon`..`sun`) record-count directory derived from the same canonical
       `/{domain}/feed` record timestamps (no second index; season and weekday
       vocabularies shared with their profile directories); each domain
       carries a 28-value `by_season_weekday` distribution, a
       `peak_season_weekday` (`null` when empty, lowest-cell ties) and
       `active_cells`, bounded by a trailing `window` (default 365 days, 1..1095),
       zero-filled over the canonical domain order with whole-scope
       `total_records` and `busiest_season_weekday`; an optional `domain` narrows
       to one domain, an optional `project_id` validates the project and scopes only
       the project-aware derivations (unknown → shared 404 `project_not_found`), and
       a malformed id/domain/window → shared 422 `validation_error`, with the
       request-id header on every response
    - **Workspace half-year/weekday directory:** `GET /workspace/half-year-weekdays?domain=&project_id=&window=` —
       authoritative per-domain h1-first half-year (`h1` = Jan-Jun, `h2` = Jul-Dec)
       × Monday-first weekday (`mon`..`sun`) record-count directory derived from the
       same canonical `/{domain}/feed` record timestamps (no second index; half-year
       and weekday vocabularies shared with their profile directories); each domain
       carries a 14-value `by_half_weekday` distribution, a `peak_half_weekday`
       (`null` when empty, lowest-cell ties) and `active_cells`, bounded by a trailing
       `window` (default 365 days, 1..1095), zero-filled over the canonical domain
       order with whole-scope `total_records` and `busiest_half_weekday`; an optional
       `domain` narrows to one domain, an optional `project_id` validates the project
       and scopes only the project-aware derivations (unknown → shared 404
       `project_not_found`), and a malformed id/domain/window → shared 422
       `validation_error`, with the request-id header on every response
     - **Workspace year/weekday directory:** `GET /workspace/year-weekdays?domain=&project_id=&window=` —
       authoritative per-domain relative-year (`y0` = anchor year, `y1`..`y3`
       earlier) × Monday-first weekday (`mon`..`sun`) record-count directory
       derived from the same canonical `/{domain}/feed` record timestamps (no
       second index; relative-year and weekday vocabularies shared with their
       profile directories); each domain carries a 28-value `by_year_weekday`
       distribution, a `peak_year_weekday` (`null` when empty, lowest-cell ties)
       and `active_cells`, bounded by a trailing `window` (default 365 days,
       1..1095 — at most four calendar years), zero-filled over the canonical
       domain order with whole-scope `total_records` and
       `busiest_year_weekday`; an optional `domain` narrows to one domain, an
       optional `project_id` validates the project and scopes only the
       project-aware derivations (unknown → shared 404 `project_not_found`), and
       a malformed id/domain/window → shared 422 `validation_error`, with the
       request-id header on every response
     - **Workspace ISO-week/weekday directory:** `GET /workspace/iso-week-weekdays?domain=&project_id=&window=` —
       authoritative per-domain ISO week-of-year (`w01`..`w53`, shared with the
       ISO-week profile directory) × Monday-first weekday (`mon`..`sun`)
       record-count directory derived from the same canonical `/{domain}/feed`
       record timestamps (no second index; ISO-week and weekday vocabularies
       shared with their profile directories); each domain carries a 371-value
       `by_week_weekday` distribution, a `peak_week_weekday` (`null` when empty,
       lowest-cell ties) and `active_cells`, bounded by a trailing `window`
       (default 365 days, 1..1095), zero-filled over the canonical domain order
       with whole-scope `total_records` and `busiest_week_weekday`; an optional
       `domain` narrows to one domain, an optional `project_id` validates the
       project and scopes only the project-aware derivations (unknown → shared
       404 `project_not_found`), and a malformed id/domain/window → shared 422
       `validation_error`, with the request-id header on every response
     - **Workspace week-of-month/weekday directory:** `GET /workspace/month-week-weekdays?domain=&project_id=&window=` —
       authoritative per-domain week-of-month (`wk1`..`wk5`, shared with the
       week-of-month profile directory) × Monday-first weekday (`mon`..`sun`)
       record-count directory derived from the same canonical `/{domain}/feed`
       record timestamps (no second index; week-of-month and weekday vocabularies
       shared with their profile directories); each domain carries a 35-value
       `by_week_weekday` distribution, a `peak_week_weekday` (`null` when empty,
       lowest-cell ties) and `active_cells`, bounded by a trailing `window`
       (default 365 days, 1..1095), zero-filled over the canonical domain order
       with whole-scope `total_records` and `busiest_week_weekday`; an optional
       `domain` narrows to one domain, an optional `project_id` validates the
       project and scopes only the project-aware derivations (unknown → shared
       404 `project_not_found`), and a malformed id/domain/window → shared 422
       `validation_error`, with the request-id header on every response
     - **Workspace day-of-month/weekday directory:** `GET /workspace/month-day-weekdays?domain=&project_id=&window=` —
       authoritative per-domain day-of-month (`d01`..`d31`, shared with the
       day-of-month profile directory) × Monday-first weekday (`mon`..`sun`)
       record-count directory derived from the same canonical `/{domain}/feed`
       record timestamps (no second index; day-of-month and weekday vocabularies
       shared with their profile directories); each domain carries a 217-value
       `by_day_weekday` distribution, a `peak_day_weekday` (`null` when empty,
       lowest-cell ties) and `active_cells`, bounded by a trailing `window`
       (default 365 days, 1..1095), zero-filled over the canonical domain order
       with whole-scope `total_records` and `busiest_day_weekday`; an optional
       `domain` narrows to one domain, an optional `project_id` validates the
       project and scopes only the project-aware derivations (unknown → shared
       404 `project_not_found`), and a malformed id/domain/window → shared 422
       `validation_error`, with the request-id header on every response
     - **Workspace day-of-year/weekday directory:** `GET /workspace/year-day-weekdays?domain=&project_id=&window=` —
       authoritative per-domain day-of-year (`d001`..`d366`, whole-year `tm_yday`
       numbering shared with the day-of-year profile directory; `d366` only fills
       on a leap day) × Monday-first weekday (`mon`..`sun`) record-count directory
       derived from the same canonical `/{domain}/feed` record timestamps (no
       second index; day-of-year and weekday vocabularies shared with their
       profile directories); each domain carries a 2562-value
       `by_year_day_weekday` distribution, a `peak_year_day_weekday` (`null` when
       empty, lowest-cell ties) and `active_cells`, bounded by a trailing `window`
       (default 365 days, 1..1095), zero-filled over the canonical domain order
       with whole-scope `total_records` and `busiest_year_day_weekday`; an optional
       `domain` narrows to one domain, an optional `project_id` validates the
       project and scopes only the project-aware derivations (unknown → shared
       404 `project_not_found`), and a malformed id/domain/window → shared 422
       `validation_error`, with the request-id header on every response
     - **Workspace minute/weekday directory:** `GET /workspace/minute-weekdays?domain=&project_id=&window=` —
       authoritative per-domain UTC minute-of-hour (`0`..`59`, shared with the
       minute-of-hour profile directory) × Monday-first weekday (`mon`..`sun`)
       record-count directory derived from the same canonical `/{domain}/feed`
       record timestamps (no second index; minute and weekday vocabularies shared
       with their profile directories); each domain carries a 420-value
       `by_minute_weekday` distribution, a `peak_minute_weekday` (`null` when
       empty, lowest-cell minute-first ties) and `active_cells`, bounded by a
       trailing `window` (default 365 days, 1..1095), zero-filled over the
       canonical domain order with whole-scope `total_records` and
       `busiest_minute_weekday`; an optional `domain` narrows to one domain, an
       optional `project_id` validates the project and scopes only the
       project-aware derivations (unknown → shared 404 `project_not_found`), and
       a malformed id/domain/window → shared 422 `validation_error`, with the
       request-id header on every response
      - **Workspace minute/hour directory:** `GET /workspace/minute-hours?domain=&project_id=&window=` —
        authoritative per-domain UTC minute-of-hour (`0`..`59`, shared with the
        minute-of-hour profile directory) × UTC hour-of-day (`0`..`23`, shared with
        the hour-of-day profile directory) record-count directory derived from the
        same canonical `/{domain}/feed` record timestamps (no second index; minute
        and hour vocabularies shared with their profile directories); each domain
        carries a 1440-value `by_minute_hour` distribution, a `peak_minute_hour`
        (`null` when empty, lowest-cell minute-first ties) and `active_cells`,
        bounded by a trailing `window` (default 365 days, 1..1095), zero-filled
        over the canonical domain order with whole-scope `total_records` and
        `busiest_minute_hour`; an optional `domain` narrows to one domain, an
        optional `project_id` validates the project and scopes only the
        project-aware derivations (unknown → shared 404 `project_not_found`), and
        a malformed id/domain/window → shared 422 `validation_error`, with the
        request-id header on every response
- **Timeline:** `GET /timeline?kind=&project_id=&limit=` — authoritative unified
  workspace stream merging the newest projects/assets/jobs/conversations/messages/
  comments/uploads into one bounded, newest-first page derived fresh from the
  same authoritative stores the individual feeds read (no second index; soft-
  deleted assets and orphan messages excluded); each entry carries its kind,
  stable id, project context, recency, a display label/detail and a badge tone,
  with a zero-filled `by_kind` breakdown and a whole-scope `total` counted before
  the `limit` page; optional `kind`/`project_id` scopes with shared 404
  `project_not_found` / 422 `validation_error` envelopes and the request-id header;
  `GET /timeline/stats?project_id=` — authoritative timeline metrics (zero-filled
  per-kind breakdown, per-project entry counts, distinct project total and
  newest-entry recency) derived from the same stream; optional project scope with
  shared 404/422 envelopes;
  `GET /timeline/{entry_key}/overview?recent_limit=` — single-entry snapshot
  (identity/lifecycle, joined project name, project-scoped zero-filled kind counts
  plus workspace context, and a bounded newest-first sibling page) addressed by a
  stable `<kind>:<uuid>` key; malformed key → shared 422, unknown entry → shared
  404 `timeline_entry_not_found`;
  `GET /timeline/calendar?project_id=&limit=` — authoritative daily activity
  calendar (newest-first page of active UTC days, each with a zero-filled per-kind
  breakdown, whole-scope day/entry totals and newest-entry recency) derived from
  the same stream; optional project scope with shared 404 `project_not_found` /
  422 `validation_error` envelopes and the request-id header;
  `GET /timeline/overview?project_id=&kind=&recent_limit=` — timeline dashboard
  snapshot combining the stats-shared whole-scope counts, zero-filled kind/project
  breakdowns and newest-entry recency with a bounded newest-first `recent_entries`
  page from the feed (only the page is narrowed by `kind`/`recent_limit`);
  optional project scope with shared 404 `project_not_found` / 422
  `validation_error` envelopes and the request-id header
- **Projects:** `GET|POST /projects`, `GET|PATCH|DELETE /projects/{id}`,
  `GET /projects/feed?org_id=&lifecycle=&limit=` — authoritative newest-first
  project feed (org-name join, lifecycle label, whole-scope total before the
  page) derived fresh from the project store;
  `GET /projects/calendar?org_id=&lifecycle=&limit=` — authoritative daily
  project calendar (newest-first page of active UTC days, each with a zero-filled
  per-lifecycle breakdown, whole-scope day/project totals and newest-project
  recency) derived fresh from the same feed; optional org/lifecycle scopes with
  shared 422 `validation_error` envelopes and the request-id header;
  `GET /projects/stats?org_id=` — authoritative portfolio metrics (lifecycle
  breakdown, cross-domain totals/averages, recency) derived from the stores;
  soft-deleted assets are excluded;
  `GET /projects/overview?org_id=&recent_limit=` — project-domain dashboard
  combining the portfolio totals/lifecycle breakdown/recency from `/projects/stats`
  with a bounded newest-first `recent_projects` page from `/projects/feed`;
  an unknown-but-valid org yields a zero-filled snapshot;
  `GET /projects/{id}/overview?recent_limit=` — authoritative single-project
  snapshot (identity + lifecycle, cross-domain counts and the newest jobs/assets)
  derived fresh from the stores; soft-deleted assets are excluded; unknown project
  uses the shared 404 envelope

- **Project tree:** `GET|POST /projects/{id}/tree`,
  `POST /projects/{id}/links/{plan|apply}`, `GET /projects/{id}/links`
- **Conversations:** `GET /conversations?project_id=`,
  `POST /projects/{id}/conversations`, `GET /conversations/{id}`,
  `GET|POST /conversations/{id}/messages`,
  `GET /conversations/feed?project_id=&limit=` — newest-first conversation feed
  (conversation/project identity with joined project name, title, message count
  and a last-message role/excerpt preview) derived from the authoritative
  conversation/message stores, with a whole-scope `total` before the `limit` page
  and a deterministic `(updated_at, conversation_id)` tie-break;
  `GET /conversations/calendar?project_id=&limit=` — newest-first page of active
  UTC days (conversations bucketed by creation day with a zero-filled
  last-message-role breakdown, whole-scope totals and newest-conversation recency;
  shared 404/422 envelopes);
  `GET /conversations/stats?project_id=` — authoritative conversation metrics
  (zero-filled role/status breakdowns, totals, average and recency) derived from
  the conversation/message stores; optional project scope with shared 404/422
  envelopes; `GET /conversations/overview?project_id=&recent_limit=` — compact
  conversation-domain dashboard snapshot combining the stats-shared whole-scope
  totals, zero-filled message role/status breakdowns and activity recency with a
  bounded newest-first `recent_conversations` page from `/conversations/feed`
  (counts/breakdowns/recency never bounded by the page; shared 404/422 envelopes);
  `GET /conversations/{id}/overview?recent_limit=` — compact
  single-conversation snapshot with identity, zero-filled role/status message
  breakdowns, a last-message role/excerpt preview and the newest messages,
  derived fresh from the conversation/message stores (no second index; shared
  404 `conversation_not_found` / 422 envelopes);
  `GET /conversations/{id}/messages/{message_id}/overview?recent_limit=` — compact
  single-message snapshot with identity/content, its 1-based chronological
  position, conversation-wide zero-filled role/status counts and a bounded
  newest-first sibling page, derived fresh from the authoritative stores (no
  second index; shared 404 `conversation_not_found` / `message_not_found` and 422
  envelopes);
  `GET /messages/feed?conversation_id=&project_id=&role=&limit=` — authoritative
  newest-first workspace message feed (message identity/content preview plus
  joined conversation/project context, role/status/attachment count; whole-scope
  `total` before the `limit` page, deterministic `(created_at, message_id)`
  tie-break, orphan messages skipped) derived fresh from the message/conversation
  stores; unknown conversation/project → shared 404, invalid `role`/`limit` →
  shared 422 envelope;
  `GET /messages/calendar?conversation_id=&project_id=&role=&limit=` — newest-first
  page of active UTC days (messages bucketed by creation day with a zero-filled
  message-role breakdown, whole-scope totals and newest-message recency) derived
  fresh from the same message feed; unknown conversation/project → shared 404,
  invalid `role` / out-of-range `limit` → shared 422 envelope;
  `GET /messages/stats?conversation_id=&project_id=&role=&status=` — authoritative
  message metrics (zero-filled role/status breakdowns, distinct conversation/project
  totals, per-conversation counts sorted by descending count, attachment total,
  average content length and newest-message recency) derived fresh from the
  message/conversation stores (no second index; orphan messages skipped);
  unknown conversation/project → shared 404, malformed id / invalid `role`/`status`
  → shared 422 envelope;
  `GET /messages/overview?conversation_id=&project_id=&role=&recent_limit=` — authoritative
  message-domain dashboard combining the stats-shared whole-scope totals, zero-filled
  role/status breakdowns, per-conversation activity, attachment/average signals and
  newest-message recency with a bounded newest-first `recent_messages` page from the
  message feed (same filters narrowed identically in both source views; only the page
  is bounded); unknown conversation/project → shared 404, malformed id / invalid
  `role` / out-of-range `recent_limit` → shared 422 envelope
- **Assets:** `GET /assets`, `POST /assets/register`,
  `GET|PATCH|DELETE /assets/{id}`,
  `GET|POST /assets/{id}/versions`, `GET /assets/{id}/relationships|lineage|download|content`,
  `GET|POST /assets/{id}/publish`, `GET|POST /assets/{id}/exports`,
  `GET /assets/feed?project_id=&limit=` — newest-first asset feed (asset/project
  identity with joined project name, type/name/status, version, byte size and
  created/updated timestamps; whole-scope `total` before the `limit` page)
  derived from the asset store; deleted assets are excluded
  `GET /assets/calendar?project_id=&type=&limit=` — authoritative daily asset
  calendar (newest-first page of active UTC days, each with a zero-filled
  per-type breakdown, whole-scope day/asset totals and newest-asset recency) derived
  fresh from the same asset feed; optional project/type scopes with shared 404
  `project_not_found` / 422 `validation_error` envelopes and the request-id header
  `GET /assets/stats?project_id=` — inventory metrics (zero-filled type/status
  breakdowns, stored bytes, version revisions, recency) derived from the asset
  store; deleted assets are excluded
  `GET /assets/overview?project_id=&recent_limit=` — asset-domain dashboard
  combining the stats-shared whole-scope totals, zero-filled type/status
  breakdowns and newest-asset recency with a bounded newest-first `recent_assets`
  page from the feed (no second index; the views cannot drift); only the recent
  page is bounded, with shared 404 `project_not_found` / 422 `validation_error`
  envelopes and the request-id header
  `GET /assets/{id}/overview?recent_limit=` — single-asset snapshot (identity +
  joined project name, current version, published flag, cross-domain counts for
  versions/upstream/downstream/comments/tags and the newest version records)
  derived from the authoritative stores; lineage counts reuse the relationship
  set and the published flag reuses the publish receipt parser
  `GET /lineage/stats?project_id=` — authoritative lineage metrics (zero-filled
  relationship-type breakdown, per-project link counts, distinct live-asset count
  and newest-link recency) derived from the asset relationship store; links from
  soft-deleted/unknown source assets are excluded
  `GET /lineage/feed?project_id=&limit=` — newest-first asset lineage feed (typed
  relationship with both endpoint asset names and joined project name; whole-scope
  `total` before the `limit` page) derived from the relationship store with a
  deterministic `(created_at, id)` tie-break; links from soft-deleted/unknown
  source assets are excluded
  `GET /lineage/calendar?project_id=&limit=` — authoritative daily lineage calendar
  derived from the same typed-relationship feed (newest-first active UTC days, each
  with a zero-filled relationship-type breakdown, whole-scope day/link totals and
  newest-link recency; bounded 1..365 page) with shared 404/422 envelopes
  `GET /lineage/overview?project_id=&recent_limit=` — authoritative lineage-domain
  dashboard combining the `/lineage/stats` whole-scope counts and zero-filled
  relationship-type/per-project breakdowns and newest-link recency with a bounded
  newest-first `recent_relationships` page from `/lineage/feed` (all from the same
  authoritative relationship store, so the views cannot drift; counts/breakdowns/
  recency never bounded by the page) with shared 404/422 envelopes
  `GET /lineage/{relationship_id}/overview?recent_limit=` — compact single-relationship
  snapshot (both endpoint assets' identity/type with joined names, project context,
  whole-source-asset upstream/downstream/type/project counts reusing the canonical
  relationship set, and a bounded newest-first `recent_relationships` page reusing
  `LineageFeedItem`) derived fresh from the relationship store; links from
  soft-deleted/unknown source assets are excluded (shared 404
  `relationship_not_found` / 422 envelopes)
  `GET /versions/stats?project_id=` — authoritative version metrics (total version
  records, distinct versioned assets, revision count, by-version distribution,
  per-project activity and newest-version recency) derived from the asset version
  store; versions of soft-deleted/unknown assets are excluded, optional project
  scope with shared 404/422 envelopes
  `GET /versions/feed?project_id=&limit=` — newest-first asset version feed
  (asset/project identity with joined project name, asset name/type, version
  number, creator and creation time; whole-scope `total` before the `limit` page)
  derived from the version store with a deterministic `(created_at, asset_id,
  version)` tie-break; versions of soft-deleted/unknown assets are excluded
  `GET /versions/calendar?project_id=&limit=` — authoritative daily version
  calendar (newest-first page of active UTC days, each with a count and an
  ascending per-version-number breakdown; whole-scope day/version totals,
  by-version breakdown and newest-version recency) derived from the same
  authoritative version feed; only active days are emitted, bounded by `limit`
  (1..365), with shared 404/422 envelopes
  `GET /versions/overview?project_id=&recent_limit=` — authoritative version
  dashboard snapshot (whole-scope version-record/versioned-asset/revision totals,
  by-version distribution, per-project activity and newest-version recency
  reusing `/versions/stats`, plus a bounded newest-first `recent_versions` page
  from `/versions/feed`; counts/breakdowns/recency never bounded by the page),
  versions of soft-deleted/unknown assets excluded, optional project scope with
  shared 404 `project_not_found` / 422 envelopes
  `GET /assets/{asset_id}/versions/{version}/overview?recent_limit=` — authoritative
  single-version snapshot (the requested version's identity and storage, joined
  parent-asset/project context, `is_latest` flag, whole-asset version/revision
  counts that reuse `/versions/stats` semantics and a bounded newest-first sibling
  list); unknown asset → shared 404 `asset_not_found`, unknown version → shared 404
  `version_not_found`, malformed path/`recent_limit` → shared 422 envelope
  `GET /publishes?project_id=&limit=` — newest-first publish feed of published
  deliverables (asset/project id + name, type, receipt version/bytes, publish
  time) derived from the same authoritative receipts; soft-deleted/unpublished
  assets and malformed receipts are excluded
  `GET /publishes/stats?project_id=` — authoritative publish metrics (total
  published assets and bytes, by-version distribution, per-project activity and
  newest-publish recency) derived from publish receipts in the asset store;
  soft-deleted/unpublished assets and malformed receipts are excluded;
  `GET /publishes/calendar?project_id=&limit=` — authoritative daily publish
  calendar derived from the same receipts as the publish feed/stats (no second
  index; newest-first active UTC days with zero-filled per-type breakdowns,
  whole-scope totals and newest-publish recency); unknown project → shared 404
  `project_not_found`, out-of-range `limit` → shared 422 envelope;
  `GET /publishes/overview?project_id=&recent_limit=` — authoritative publishing
  dashboard snapshot derived from the same publish receipts as the feed/stats (no
  second index) — whole-scope published-asset/byte totals and by-version/per-project
  breakdowns reusing `/publishes/stats`, newest-publish recency and a bounded
  newest-first `recent_publishes` page reusing the feed item shape; counts/breakdowns/
  recency are never bounded by the page; unknown project → shared 404
  `project_not_found`, malformed id/`recent_limit` → shared 422 envelope
  `GET /publishes/{asset_id}/overview?recent_limit=` — single-publication snapshot
  (receipt identity + joined project name, whole-project publish count/byte totals
  and a bounded newest-first sibling page reusing the feed item shape); unknown
  asset → shared 404 `asset_not_found`, no usable receipt → shared 404
  `publish_not_found`, malformed path/`recent_limit` → shared 422 envelope
- **Uploads:** `POST /uploads`, `PUT /uploads/{id}`, `GET /uploads/{id}/content`,
  `GET /uploads/feed?project_id=&limit=` — newest-first upload-ticket feed (ticket
  + project identity, filename/content type, lifecycle status, declared/uploaded
  bytes and creation/expiry times) derived from the upload store, with a whole-scope
  `total` before the `limit` page and a deterministic `(created_at, upload_id)` tie-break;
  `GET /uploads/stats?project_id=` — authoritative upload-ticket metrics
  (zero-filled pending/complete breakdown, per-project activity, completed byte
  totals and newest-ticket recency) derived from the upload store; optional
  project scope with shared 404/422 envelopes;
  `GET /uploads/overview?project_id=&recent_limit=` — authoritative upload
  dashboard snapshot derived from the same upload store as the feed/stats (no
  second index) — whole-scope ticket/pending/complete/byte totals and
  pending/complete + per-project breakdowns reusing `/uploads/stats`,
  newest-ticket recency and a bounded newest-first `recent_uploads` page reusing
  the feed item shape; counts/breakdowns/recency are never bounded by the page;
  unknown project → shared 404 `project_not_found`, malformed id/`recent_limit` →
  shared 422 envelope;
  `GET /uploads/calendar?project_id=&limit=` — newest-first page of active UTC days
  derived from the same upload feed (per-day zero-filled pending/complete breakdown,
  whole-scope `total`/`total_uploads`/`by_status` and newest-ticket recency before the
  1..365 page); optional project scope with shared 404/422 envelopes;
  `GET /uploads/{id}/overview` — single-ticket snapshot (identity, joined project
  name, byte accounting, derived remaining/progress/expiry and whole-project
  upload activity reusing the stats per-project bucket); unknown ticket → shared
  404 `upload_not_found`, malformed id → shared 422 envelope
- **Operations/jobs:** `GET /operations`, `GET /operations/{id}`,
  `GET /operations/feed?streaming=&provider_id=&limit=` — deterministic operation
  catalog feed (identity/display, asset types, settings count, streaming flag and
  sorted/deduplicated provider bindings; whole-scope `total` before the bounded
  page) projected fresh from the authoritative catalog, with optional
  `streaming`/`provider_id` filters;
  `GET /operations/{operation_id}/overview` — authoritative single-operation
  snapshot (catalog identity/shape, declared provider ids and the actual
  advertising fleet with advertised-vs-catalog schema-drift flags, plus
  zero-filled shape/coverage counts) derived from the catalog + provider store;
  shared 404 envelope for an unknown operation;
  `GET /operations/stats` — authoritative catalog metrics (total/streaming/
  provider coverage, setting counts and zero-free asset-type breakdowns) derived
  from the operation catalog;
  `GET /operations/overview?streaming=&provider_id=&limit=` — authoritative
  operation-catalog dashboard snapshot combining `/operations/stats` whole-scope
  totals + deterministic asset-type breakdowns with a bounded `/operations/feed`
  page, all from the same catalog (no second index; only the page is bounded);
  both filters narrow the whole snapshot with a shared 422 envelope
  `GET /operations/{operation_id}/stats?project_id=` — authoritative single-operation
  execution metrics (zero-filled lifecycle status breakdown reusing the
  `/jobs/stats` buckets, per-status totals, terminal success rate, in-flight/
  completed counts, mean duration and newest-job recency) derived fresh from the
  job store; optional project scope; unknown operation → shared 404
  `operation_not_found`, unknown project → `project_not_found`, malformed id →
  shared 422 envelope
  `GET /operations/{operation_id}/jobs?project_id=&status=&limit=` — authoritative
  newest-first feed of the jobs that executed one catalog operation (reusing the
  `/jobs/feed` item projection, with joined project names, a whole-scope `total`
  before the bounded page and deterministic `(created_at, job_id)` ordering)
  derived fresh from the job store; unknown operation → shared 404
  `operation_not_found`, unknown project → `project_not_found`, invalid status /
  limit / id → shared 422 envelope
  `GET|POST /jobs`, `GET /jobs/{id}`, `GET /jobs/{id}/events`,
  `POST /jobs/{id}/cancel|retry|run`,
  `GET /jobs/{id}/events/stream` (SSE, `since`/`idle_timeout`)
  `GET /jobs/{id}/logs?level=&since_seq=&limit=` — authoritative per-job
  execution log (chronological, severity-filtered, cursor-paginated entries with
  a total) derived from the job event store; shared 404/422 envelopes
  `GET /jobs/queue?project_id=&limit=` — authoritative dispatch queue (active
  queued/running jobs in FIFO order with positions, whole-queue waiting/running
  counters and a bounded page) derived from the job store; shared 404/422 envelopes
  `GET /jobs/feed?project_id=&status=&limit=` — authoritative newest-first job
  feed (project-name join, lifecycle fields and whole-scope total before the
  bounded page) derived from the job store; shared 404/422 envelopes
  `GET /jobs/overview?project_id=&recent_limit=` — job-domain dashboard combining
  the `/jobs/stats` whole-scope totals, zero-filled status/per-operation
  breakdowns and success/in-flight/completed/timing signals with a bounded
  newest-first `/jobs/feed` `recent_jobs` page from the same authoritative job
  store (no second index, views cannot drift); only the recent page is bounded
  by `recent_limit`, optional project scope with shared 404/422 envelopes
  `GET /jobs/calendar?project_id=&status=&limit=` — authoritative daily job
  calendar (newest-first page of active UTC days, each with a zero-filled
  per-status breakdown, whole-scope day/job totals and newest-job recency) derived
  fresh from the same job feed; optional project/status scopes with shared 404
  `project_not_found` / 422 `validation_error` envelopes and the request-id header
  `GET /jobs/{job_id}/overview?recent_limit=` — authoritative single-job snapshot
  (identity + terminal result/error, joined project name, event/retry totals with
  a zero-filled event-type breakdown, and the newest events bounded by
  `recent_limit`) derived fresh from the job/event/retry stores; shared 404/422
  envelopes
  `GET /events/feed?project_id=&type=&limit=` — authoritative newest-first job
  event feed (operation/project-name join, all event lifecycle fields and a
  whole-scope total before the bounded page) derived from the job event store;
  `/events/stats` aggregates the same stream. Orphan events are excluded; shared
  404/422 envelopes
  `GET /events/stats?project_id=` — authoritative job-event stream metrics
  (zero-filled event-type breakdown, per-job event counts with recency and
  newest-event recency) derived from the authoritative job event store; an
  optional project scope joins events to jobs with shared 404/422 envelopes
  `GET /events/overview?project_id=&recent_limit=` — authoritative event-domain
  dashboard snapshot combining `/events/stats` whole-scope event/job totals,
  zero-filled event-type/per-job breakdowns and newest-event recency with a
  bounded newest-first `recent_events` page from `/events/feed`, all from the
  same event store (no second index; only the page is bounded); optional
  project scope with shared 404/422 envelopes
  `GET /events/calendar?project_id=&type=&limit=` — authoritative newest-first
  page of active UTC days derived from the same event feed `/events/feed` reads
  (each day with an ISO date, event count and a zero-filled canonical event-type
  breakdown, plus whole-scope totals and newest-event recency); optional
  project/type scopes narrow the same derivation with shared 404/422 envelopes
  `GET /jobs/{job_id}/events/{seq}/overview?recent_limit=` — authoritative
  single-event snapshot (event identity/lifecycle fields, joined operation/project
  names, a whole-job zero-filled event-type breakdown and the newest sibling
  events bounded by `recent_limit`) derived fresh from the job/event stores;
  shared 404 `job_not_found`/`event_not_found` and 422 envelopes
  `GET /retries/stats?project_id=` — authoritative job retry metrics
  (zero-filled retried-jobs-by-status breakdown, per-project retry/job counts,
  accepted-retry totals and newest retried-job activity) derived from the
  authoritative `JOB_RETRIES` idempotency ledger joined to jobs; orphaned
  entries are excluded and an optional project scope uses shared 404/422
  envelopes
  `GET /retries/feed?project_id=&limit=` — authoritative newest-first feed of
  retried jobs derived from the same `JOB_RETRIES` ledger joined to jobs/projects
  (operation/lifecycle fields, accepted-retry count and joined project name;
  whole-scope `total` before the bounded page); orphan entries are excluded and
  an optional project scope uses shared 404/422 envelopes
  `GET /retries/calendar?project_id=&limit=` — authoritative daily retry calendar
  (newest-first active UTC days, each with a count and a zero-filled canonical
  per-status breakdown, plus whole-scope day/job/retry totals and newest-retry
  recency) derived from the same feed so the two views cannot drift; only active
  days are emitted, bounded 1..365 `limit`, optional project scope with shared
  404/422 envelopes
  `GET /retries/overview?project_id=&recent_limit=` — authoritative retry-domain
  dashboard snapshot combining the whole-scope retry/job totals, zero-filled
  per-status and per-project breakdowns and newest-retry recency from
  `/retries/stats` with a bounded newest-first retried-job page from
  `/retries/feed`; both source views reuse the same derivation so they cannot
  drift, only `recent_retries` is paged, and an optional project scope uses the
  shared 404/422 envelopes
  `GET /retries/{job_id}/overview?recent_limit=` — authoritative single-retry
  snapshot (job identity/lifecycle, joined project name, whole-project/whole-
  workspace retry counts and a bounded newest-first sibling page reusing the
  `RetryFeedItem` shape) derived fresh from the same ledger; unknown job → shared
  404 `job_not_found`, no accepted retries → shared 404 `retry_not_found`, bad
  id/`recent_limit` → shared 422 envelope
- **Providers/adapters:** `GET /providers`, `GET /providers/{id}`,
  `GET /providers/feed?location=&status=&limit=` — deterministic provider feed
  (identity/health, sorted advertised operation ids and capability count;
  whole-scope `total` before the bounded page) derived fresh from the provider
  store, with optional location/status filters;
  `GET /providers/stats?location=&status=` — authoritative fleet metrics
  (zero-filled health/location breakdowns, capability/operation coverage) derived
  from the provider store, with optional location/status filters
  `GET /providers/{id}/overview` — authoritative single-provider snapshot
  (identity/health, sorted advertised operation ids, capability/coverage totals
  and catalog-backed operations with advertised-vs-catalog schema matching)
  joined fresh from the provider store and the versioned operation catalog;
  unknown provider uses the shared 404 `provider_not_found` envelope
  `GET /providers/overview?location=&status=&limit=` — authoritative provider-domain
  dashboard snapshot combining the `/providers/stats` whole-scope fleet counts and
  zero-filled status/location/operation breakdowns with a bounded deterministic
  `/providers/feed` page from the same store (no second index, views cannot drift);
  only the page is bounded by `limit`, filters narrow the whole snapshot, and
  invalid filters/`limit` use the shared 422 envelope
  `GET /capabilities`, `GET /capabilities/{operation_id}/overview` — authoritative
  single-capability snapshot (catalog binding, sorted/deduplicated advertising
  providers with advertised-vs-catalog schema matching and a zero-filled
  health/location breakdown) derived fresh from the provider store and the
  versioned catalog; unknown capability → shared 404 `capability_not_found`;
  `GET /capabilities/stats` — authoritative capability-catalog metrics (catalog
  vs. provider-only coverage, advertised/unadvertised and schema-aligned/drifted
  splits, zero-filled provider health/location advertisement breakdowns) derived
  fresh from the provider store and the versioned catalog;
  `GET /capabilities/feed?location=&status=&limit=` — authoritative bounded,
  deterministic capability feed (catalog/provider-advertisement union with each
  capability's catalog binding, advertising providers and health coverage) derived
  fresh from the provider store and the versioned catalog, with optional
  location/status filters and shared 422 envelopes;
  `GET /capabilities/overview?location=&status=&limit=` — authoritative
  capability-domain dashboard snapshot combining the `/capabilities/stats`
  whole-scope catalog totals and zero-filled health/location breakdowns with a
  bounded ascending-operation-id `/capabilities/feed` page from the same catalog
  and provider store (no second index, views cannot drift); only the page is
  bounded by `limit`, both filters narrow the whole snapshot identically, and
  invalid filters/`limit` use the shared 422 envelope;
  `GET /adapters`, `GET /adapters/{id}/health`
- **Orchestration/collaboration:** `GET|POST /orchestration/plans`,
  `GET|POST /orchestration/runs`, `GET /orchestration/plans/{id}`,
  `GET /orchestration/runs/{id}`, `GET /orchestration/stats?project_id=` —
  authoritative orchestration metrics (zero-filled lifecycle-stage breakdown,
  per-project plan/run activity, plan-step and linked-job totals, newest-plan/run
  recency) derived from the plan/run stores; runs are joined to plans for project
  attribution and unknown `project_id` uses the shared 404 envelope
  `GET /orchestration/feed?project_id=&kind=&limit=` — authoritative newest-first
  feed of plans and runs derived from the same plan/run stores (kind + project
  scope, joined project name, plan-step/run-job counts, whole-scope total before
  the `limit` page; orphan runs excluded, shared 404/422 envelopes)
  `GET /orchestration/calendar?project_id=&kind=&limit=` — authoritative newest-first
  page of active UTC days derived from the same plan/run feed (per-day and
  whole-scope zero-filled plan/run `by_kind` breakdowns, day/item totals before the
  `limit` page, newest-item recency; orphan runs excluded, shared 404/422 envelopes)
  `GET /orchestration/overview?project_id=&kind=&recent_limit=` — orchestration-domain
  dashboard snapshot combining the `/orchestration/stats` whole-scope totals and
  zero-filled lifecycle-stage/per-project breakdowns with a bounded newest-first
  plan/run page from `/orchestration/feed` (`kind` narrows only that page; both
  recency signals stay stats-shared); unknown `project_id` uses the shared 404
  envelope, malformed ids / bad `kind` / out-of-range `recent_limit` use the shared
  422 envelope
  `GET /orchestration/plans/{plan_id}/overview?recent_limit=` — compact single-plan
  snapshot (identity + joined project name, whole-scope step/run/job totals,
  zero-filled run-stage breakdown shared with `/orchestration/stats` and newest
  runs bounded by `recent_limit`) derived fresh from the plan/run stores; unknown
  plan uses the shared 404 `plan_not_found` envelope
  `GET /orchestration/runs/{run_id}/overview?recent_limit=` — compact single-run
  snapshot (run identity + joined plan/project context, whole-scope linked/resolved
  job and plan-step counts, zero-filled job-status breakdown shared with
  `/jobs/stats`, newest linked jobs bounded by `recent_limit`) derived fresh from
  the run/plan/job stores; unknown run uses the shared 404 `run_not_found` envelope
  `GET|POST /presence`,
  `GET|POST /comments`, `GET /storage/stats`,
  `GET /comments/feed?project_id=&limit=` — authoritative newest-first comment
  feed (project-name join, asset reference and whole-scope total before the
  `limit` page) derived from the comment store; optional project scope with
  shared 404/422 envelopes
  `GET /comments/calendar?project_id=&limit=` — authoritative daily comment
  calendar (newest-first active UTC days with a zero-filled asset/project
  reference breakdown, whole-scope day/comment totals and newest-comment recency,
  all derived from the same comment feed) with bounded 1..365 page, optional
  project scope and shared 404/422 envelopes
  `GET /collaboration/stats?project_id=` — authoritative collaboration metrics
  (zero-filled presence-state breakdown, per-project activity counts, distinct
  participant count and newest-signal recency) derived from the presence/comment
  stores; optional project scope with shared 404/422 envelopes
  `GET /collaboration/feed?project_id=&signal=&limit=` — authoritative newest-first
  feed of presence/comment signals derived from the same presence/comment stores
  (coarse presence/comment kind, joined project name, unified recency and
  whole-scope total before the `limit` page; optional project + signal filters with
  shared 404/422 envelopes)
  `GET /collaboration/overview?project_id=&recent_limit=` — authoritative
  collaboration-domain dashboard combining the `/collaboration/stats` whole-scope
  presence/comment/participant counts, zero-filled `by_state` and `by_project`
  breakdowns and whole-scope recency with a bounded newest-first `recent_signals`
  page from `/collaboration/feed` (all from the same presence/comment stores, no
  second index); only the recent page is bounded, optional project scope with
  shared 404/422 envelopes
  `GET /collaboration/calendar?project_id=&signal=&limit=` — authoritative daily
  collaboration-signal calendar (newest-first page of active UTC days, each with a
  zero-filled per-signal presence/comment `by_kind` breakdown and whole-scope
  `total`/`total_signals`) derived fresh from the same feed so the calendar, feed
  and stats cannot drift; optional `project_id`/`signal` filters, shared 404/422
  envelopes
  `GET /collaboration/{signal_key}/overview?recent_limit=` — authoritative
  single-signal snapshot (identity + joined project name, project-scoped
  presence/comment/participant counts and zero-filled `by_state` shared with
  `/collaboration/stats`, plus a bounded newest-first same-project sibling page)
  addressed by `<signal>:<project_id>:<signal_id>`, with shared 404/422 envelopes
  `GET /comments/stats?project_id=` — authoritative comment metrics (zero-filled
  asset/project reference breakdown, per-project and per-author comment counts,
  distinct author/project totals and newest-comment recency) derived from the
  comment store; optional project scope with shared 404/422 envelopes
  `GET /comments/overview?project_id=&recent_limit=` — authoritative comment-domain
  dashboard combining the whole-scope counts, zero-filled reference/per-project/
  per-author breakdowns and newest-comment recency shared with `/comments/stats`
  with a bounded newest-first `recent_comments` page from `/comments/feed`; counts,
  breakdowns and recency never bounded by the page
  `GET /comments/{comment_id}/overview?recent_limit=` — single-comment snapshot
  (identity + joined project name, canonical asset/project reference, whole-project
  and same-thread comment activity shared with `/comments/stats`, newest-first
  same-thread comments bounded by `recent_limit`) derived fresh from the comment
  store; unknown comment uses the shared 404 `comment_not_found` envelope
- **Auth/orgs:** `POST /auth/login|refresh|logout`, `GET /auth/session|me`,
  `GET|POST /orgs` (alias `/organizations`), `GET /orgs/{id}`,
  `GET|POST /orgs/{id}/members`,
  `GET /orgs/stats?org_id=` (alias `/organizations/stats`) — authoritative
  membership metrics (organization/member/user totals, zero-filled role
  breakdown, per-organization counts, average and recency) derived from the
  auth store; optional org scope with shared 422 envelope
  `GET /orgs/feed?limit=` (alias `/organizations/feed`) — authoritative newest-first
  organization feed (member/project activity joins, whole-scope total before the
  `limit` page) derived from the auth/project stores; shared 422 envelope
  `GET /orgs/calendar?limit=` (alias `/organizations/calendar`) — authoritative
  newest-first page of active UTC days derived from the organization feed, each
  day with a zero-filled active/empty adoption-activity breakdown, whole-scope
  totals and newest-organization recency before the bounded `limit` page; shared
  422 envelope
  `GET /orgs/overview?org_id=&recent_limit=` (alias `/organizations/overview`) —
  authoritative organization-domain dashboard snapshot combining the whole-scope
  `/orgs/stats` membership totals/role+per-org breakdowns/recency with a bounded
  newest-first `/orgs/feed` page; unknown-but-valid `org_id` yields a zero-filled
  200, malformed id/invalid limit use the shared 422 envelope
  `GET /orgs/{id}/overview?recent_limit=` (alias `/organizations/{id}/overview`) —
  authoritative single-organization snapshot (identity, whole-scope
  member/project counts, a zero-filled role breakdown and bounded newest-first
  members/projects) derived from the auth/project stores; shared 404
  `organization_not_found` / 422 envelopes
  `GET /users/{id}/overview?recent_limit=` — authoritative single-user profile
  snapshot (identity, joined organization memberships, whole-scope
  organization/project/conversation/comment/presence counts and bounded
  newest-first projects/comments) derived fresh from the authoritative stores;
  shared 404 `user_not_found` / 422 envelopes
  `GET /users/overview?org_id=&recent_limit=` — authoritative user-domain
  dashboard snapshot combining the whole-scope `/users/stats` community
  totals/role+per-org membership breakdowns/recency with a bounded newest-first
  `/users/feed` account page; `org_id` scopes membership breakdowns and joined
  counts while user identity totals stay global, invalid id/limit use the shared
  422 envelope
  `GET /users/stats?org_id=` — authoritative user/community metrics (global
  account/avatar totals, zero-filled role and per-organization membership
  breakdowns, 3-decimal average and newest-account recency) derived from the
  auth store; reuses the `/orgs/stats` canonical membership contracts; optional
  org scope narrows only the membership breakdowns, with a shared 422 envelope
  `GET /users/feed?org_id=&limit=` — authoritative newest-first feed of registered
  accounts (identity/avatar, joined membership-activity count, whole-scope total
  before the `limit` page) derived from the auth store with a deterministic
  `(created_at, user_id)` tie-break; the `org_id` scope narrows only the membership
  counts while the account list stays global (matching `/users/stats?org_id=`),
  with shared 404-free/422 envelopes
  `GET /users/calendar?org_id=&limit=` — authoritative newest-first page of active
  UTC account-registration days derived from the same feed projection (date,
  account count and zero-filled avatar-coverage breakdown per day; whole-scope
  day/account/membership totals, overall avatar breakdown and newest-account
  recency; only active days emitted, newest-first ISO ordering and `total`/
  `total_users` before the bounded `limit` page); `org_id` narrows only the
  membership total while account identity stays global, with a shared 422
  envelope
  `GET /orgs/{org_id}/members/{user_id}/overview?recent_limit=` — authoritative
  single-membership snapshot (joined org/user identity, role + join date,
  whole-scope project/conversation/comment/presence activity scoped to the org,
  and bounded newest-first projects/comments) derived fresh from the
  authoritative stores; shared 404 `organization_not_found` / `user_not_found` /
  `membership_not_found` and 422 envelopes
  `GET /memberships/feed?org_id=&role=&limit=` — authoritative newest-first feed
  of org memberships (joined org identity, user identity/avatar, canonical role,
  join date, whole-scope total before the `limit` page) derived from the auth
  store with a deterministic `(joined_at, org_id, user_id)` tie-break; optional
  `org_id`/`role` scopes and shared 422 envelope
  `GET /memberships/stats?org_id=&role=` — authoritative workspace membership
  metrics (zero-filled role/per-organization breakdowns, distinct user/organization
  totals, 3-decimal average and newest-membership recency) derived fresh from the
  auth store, reusing the `/orgs/stats` canonical contracts so the views cannot
  drift; optional `org_id`/`role` scopes, unknown-org zero-filled 200 and shared
  422 envelope
  `GET /memberships/calendar?org_id=&role=&limit=` — authoritative daily
  membership calendar (newest-first page of active UTC days, each with a
  zero-filled canonical role breakdown) derived fresh from the same feed so the
  calendar, feed and stats cannot drift; whole-scope `total`/`total_memberships`
  and `by_role` before the bounded page, optional `org_id`/`role` scopes,
  unknown-org zero-filled 200 and shared 422 envelope
  `GET /memberships/overview?org_id=&role=&recent_limit=` — authoritative
  membership dashboard snapshot (whole-scope totals, zero-filled role/per-org
  breakdowns and newest-membership recency shared with `/memberships/stats`, plus
  a bounded newest-first page from `/memberships/feed`) derived fresh from the
  auth store so the three views cannot drift; optional `org_id`/`role` scopes,
  unknown-org zero-filled 200 and shared 422 envelope
- **Extensions:** `GET /extensions/registry`, `GET /extensions`,
  `POST /extensions/install`, `GET /extensions/{id}`,
  `POST /extensions/{id}/enable|disable`, `DELETE /extensions/{id}`,
  `GET /extensions/feed?type=&status=&limit=` — authoritative newest-first feed
  of installed extensions (manifest display fields, lifecycle status, trust
  flags and install time; whole-scope `total` before the `limit` page) derived
  from the extension store with a deterministic `(installed_at, extension_id)`
  tie-break and optional type/status filters; shared 422 envelope
  `GET /extensions/calendar?type=&status=&limit=` — authoritative newest-first
  page of active UTC installation days (ISO date, count and zero-filled per-type
  breakdown) derived fresh from the same extension feed so the calendar, feed and
  stats cannot drift; whole-scope `total`/`total_extensions` and `by_type` before
  the bounded page, optional type/status filters and a shared 422 envelope
  `GET /extensions/stats?type=&status=` — authoritative registry/installation
  metrics (zero-filled type/status breakdowns, trust flags, permission/capability
  coverage) derived from the extension stores, with optional type/status filters
  `GET /extensions/overview?type=&status=&limit=` — authoritative extension-domain
  snapshot combining the whole-scope `/extensions/stats` counts and zero-filled
  type/status/permission breakdowns with a bounded deterministic `/extensions/feed`
  page from the same extension stores (no second index, views cannot drift); only
  the extensions page is bounded by `limit`, both filters narrow the whole snapshot,
  shared 422 envelope for invalid filters/limit, literal path registered before
  `/extensions/{extension_id}`
  `GET /extensions/{id}/overview` — authoritative single-extension snapshot
  (manifest identity, lifecycle/trust state and a sorted deduplicated declared
  permission/capability/provider/UI/dependency scope with counts agreeing with the
  emitted lists) derived fresh from the extension store; shared 404
  `extension_not_found` / 422 `validation_error` envelopes
- **Pipelines:** `GET|POST /pipelines/lora`, `/pipelines/shot`, `/pipelines/splat`
  (each with `GET /pipelines/<kind>/{id}`)
  `GET /pipelines/feed?project_id=&kind=&limit=` — newest-first workspace feed of
  LoRA/shot/splat chains with joined project name, job/asset counts and a
  deterministic `(created_at, chain_id)` tie-break; whole-scope `total` before the
  `limit` page, optional `project_id`/`kind` filters, shared 404/422 envelopes
  `GET /pipelines/stats?project_id=` — authoritative production-pipeline metrics
  (zero-filled per-kind chain/job/asset breakdowns, per-project chain counts,
  totals and newest-chain recency) derived from the chain stores; unknown
  `project_id` uses the shared 404 envelope
  `GET /pipelines/calendar?project_id=&kind=&limit=` — newest-first page of active
  UTC days derived from the same chain feed (no second index), each day with an ISO
  date, chain count and a zero-filled per-kind (training/shot/splat) breakdown,
  plus whole-scope day/chain totals, an overall `by_kind` and newest-chain recency;
  only active days emitted with `total`/`total_chains` before the bounded `limit`
  page, optional `project_id`/`kind` filters and shared 404/422 envelopes
  `GET /pipelines/overview?project_id=&recent_limit=` — pipeline-domain dashboard
  snapshot combining the authoritative stats and feed projections (no second index):
  whole-scope chain/job/asset counts, zero-filled per-kind/per-project breakdowns
  (agreeing with `/pipelines/stats`), a bounded newest-first `recent_chains` page from
  `/pipelines/feed` and newest-chain recency; only `recent_chains` is bounded by
  `recent_limit`, optional `project_id` scope, shared 404/422 envelopes
  `GET /pipelines/{chain_id}/overview?recent_limit=` — compact single-chain snapshot:
  identity/canonical kind, joined project name, whole-scope job/asset counts (reusing
  the stats/feed derivation) and bounded newest-first linked jobs/assets resolved from
  the authoritative stores (orphan/deleted links skipped); unknown chain uses the
  shared 404 `chain_not_found` envelope, bad id/limit uses the shared 422 envelope
- **Exports:** `GET /projects/{id}/exports`, `GET /assets/{id}/exports`
- **Search:** `GET /search?q=&kind=&limit=` — ranked, best-first project/asset/
  conversation matches derived from the authoritative stores (no second index);
  blank queries and no-match queries return an empty `results` list
  `GET /search/stats?project_id=` — authoritative index-coverage metrics (zero-filled
  per-kind document counts, total, newest-document recency) derived from the same
  stores the search reads; soft-deleted assets are excluded, optional project scope
  with shared 404/422 envelopes
   `GET /search/feed?project_id=&kind=&limit=` — newest-first feed of searchable
   project/asset/conversation documents derived from the same authoritative stores
   (no second index), with a whole-scope `total` before the `limit` page, joined
   project names, soft-deleted-asset exclusion, optional `project_id`/`kind` filters
   and shared 404/422 envelopes
   `GET /search/overview?project_id=&recent_limit=` — authoritative search-domain
   dashboard combining the stats-shared whole-scope document total, zero-filled
   per-kind breakdown and newest-document recency with a bounded newest-first
   `recent_documents` page from the feed (the three views cannot drift); optional
   project scope with shared 404/422 envelopes
   `GET /search/calendar?project_id=&kind=&limit=` — authoritative daily search-document
   calendar (newest-first page of active UTC days, each with a zero-filled per-kind
   breakdown and whole-scope `total`/`total_documents`) derived fresh from the same
   feed so the calendar, feed and index stats cannot drift; soft-deleted assets
   excluded, optional `project_id`/`kind` filters, shared 404/422 envelopes
   `GET /search/{kind}/{id}/overview?recent_limit=` — compact single-document snapshot
   (identity/display, joined project name, stats-shared per-kind/project counts and a
   bounded newest-first sibling page reusing the `SearchFeedItem` shape); unknown
   document uses the shared 404 `search_document_not_found` envelope, bad path/limit
   uses the shared 422 envelope
   `GET /search/suggest?q=&kind=&limit=` — compact autocomplete suggestions (kind,
   stable id, display/sub labels and score) reusing the exact `/search` ranking so
   a suggestion always expands into the same full result; whole-scope `total` before
   the bounded page, soft-deleted assets excluded, optional kind filter and shared
   422 envelope
- **Tags:** `GET /tags?project_id=&prefix=&limit=` — most-used-first asset tag
  facets (count of non-deleted assets per tag) derived from the authoritative
  store; optional case-insensitive prefix filter for autocomplete
  `GET /tags/stats?project_id=` — tag-index metrics (distinct tags, tagged assets,
  distinct asset-to-tag assignments, 3-decimal average and most-used tag, plus
  per-project activity) derived from the same asset store; unknown project uses
  the shared 404 envelope
  `GET /tags/feed?project_id=&limit=` — newest-first feed of distinct tags derived
  from the same asset store (per-tag distinct live-asset/project counts and the
  newest-tagged-asset recency, with a case-insensitive tie-break); whole-scope
  `total` before the page, unknown project uses the shared 404 envelope, bad
  id/limit the shared 422
  `GET /tags/calendar?project_id=&limit=` — newest-first page of active UTC days
  derived from the same tag feed (each tag bucketed by the day its newest live
  asset was tagged, with a deterministic per-project breakdown); whole-scope
  `total` (active days)/`total_tags`/`by_project` before the bounded page,
  unknown project → shared 404 `project_not_found`, bad id/limit → shared 422
  `GET /tags/overview?project_id=&recent_limit=` — authoritative tag-domain
  dashboard snapshot derived from the same asset store as the index/stats/feed
  (no second index) — whole-scope tag/asset/assignment/most-used counts and a
  per-project breakdown reusing `/tags/stats`, the most-used tag and a bounded
  newest-first `recent_tags` page reusing the feed item shape; the recency signal
  is whole-scope (never bounded by the page); unknown project → shared 404
  `project_not_found`, malformed id/`recent_limit` → shared 422 `validation_error`
  `GET /tags/{tag}/overview?project_id=&recent_limit=` — compact single-tag snapshot
  with whole-scope counts (tagged assets/projects, assets in scope) and a bounded
  newest-first page of tagged assets reusing the canonical `AssetFeedItem` shape;
  unknown tag/project uses the shared 404 envelope, bad id/limit the shared 422

All non-2xx responses use the shared `ErrorResponse` envelope with an
`X-Request-ID` header. Bearer tokens from `POST /auth/login` authenticate
`/auth/me`, `/auth/session` and `POST /auth/logout`; other endpoints accept
`X-User-Id`/`X-Org-Id` headers or the configured development identities.
Logout returns `204` and revokes both the bearer access token and its paired
refresh token. Refresh rotation is single-use under concurrent replay and
retires the previous pair; session reads never mint replacement tokens.

## Testing

```bash
cd backend
python3 -m pytest -q
```

Tests run every API test against both storage backends, verify SQLite
persistence across restarts, and check Pydantic/TypeScript contract parity in
`tests/test_contract_parity.py`.

## Boundaries / integration dependencies

- **Auth**: dev-local adapter only. Tokens are opaque random strings in the
  document store; no external IdP, JWT verification or password hashing yet.
  Access/refresh pairs are revocable via `POST /auth/logout`; refresh rotation
  uses the store's atomic compare-and-delete primitive so only one concurrent
  replay can succeed.
- **Uploads**: dev-local filesystem adapter. The ticket contract is stable; an
  S3 adapter will return real presigned URLs.
- **Assets**: version 1 is recorded on registration; `POST /assets/{id}/versions`
  creates subsequent versions. Publishing copies bytes into `Publish/` with a
  `_vNNN` suffix and a JSON receipt; re-publishing different bytes for the same
  version is rejected.
- **Real-time**: job events stream over SSE (`/jobs/{id}/events/stream`) with a
  polling fallback (`GET /jobs/{id}/events`). Presence is polled via
  `/presence`; the shared `StreamEvent` contract is not wired to a conversation
  WebSocket yet.
- **Adapters/execution**: local and cloud runtimes are CPU-only simulations
  behind one `ExecutionAdapter` contract. No ComfyUI/RunPod/GPU connection yet
  (see P4.5 in the backlog).
- **Pagination**: asset `cursor` is the last asset ID from the previous page
  (keyset). The shared `Asset[]` response has no `next_cursor`; this limitation
  is tracked for a future contract revision.
