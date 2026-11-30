"""FastAPI application factory.

Mounts the stable application API under ``/api/v1`` (see
docs/API.md). All non-2xx responses use the shared error envelope.
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import APP_VERSION, Settings
from .errors import ApiError
from .repositories import Repositories
from .routers import (
    activity,
    activity_stats,
    activity_calendar,
    activity_domain_overview,
    activity_overview,
    adapters,
    asset_calendar,
    asset_feed,
    asset_stats,
    asset_overview,
    asset_domain_overview,
    assets,
    audit,
    auth,
    capability_overview,
    capability_stats,
    capability_feed,
    capability_domain_overview,
    conversations,
    conversation_feed,
    conversation_calendar,
    conversation_stats,
    conversation_domain_overview,
    conversation_overview,
    message_overview,
    message_feed,
    message_calendar,
    message_stats,
    message_domain_overview,
    collaboration_stats,
    collaboration_feed,
    collaboration_domain_overview,
    collaboration_calendar,
    collaboration_overview,
    comment_feed,
    comment_calendar,
    comment_stats,
    comment_domain_overview,
    comment_overview,
    dashboard,
    workspace_health,
    workspace_overview,
    workspace_projects,
    workspace_assets,
    workspace_jobs,
    workspace_conversations,
    workspace_comments,
    workspace_uploads,
    workspace_publishes,
    workspace_events,
    workspace_versions,
    workspace_lineage,
    workspace_activity,
    workspace_messages,
    workspace_retries,
    workspace_extensions,
    workspace_providers,
    workspace_capabilities,
    workspace_operations,
    workspace_pipelines,
    workspace_tags,
    workspace_users,
    workspace_organizations,
    workspace_memberships,
    workspace_search,
    workspace_collaboration,
    workspace_timeline,
    workspace_orchestration,
    workspace_calendar,
    workspace_stats,
    workspace_domains,
    workspace_feeds,
    workspace_peaks,
    workspace_trends,
    workspace_streaks,
    workspace_weekdays,
    workspace_months,
    workspace_quarters,
    workspace_years,
    workspace_month_days,
    workspace_year_days,
    workspace_weeks,
    workspace_month_weeks,
    workspace_half_years,
    workspace_seasons,
    workspace_day_types,
    workspace_hours,
    workspace_day_parts,
    workspace_minutes,
    workspace_week_hours,
    workspace_month_hours,
    workspace_quarter_hours,
    workspace_year_hours,
    workspace_month_day_hours,
    workspace_year_week_hours,
    workspace_season_hours,
    workspace_half_year_hours,
    workspace_year_day_hours,
    workspace_day_type_hours,
    workspace_day_part_hours,
    workspace_weekday_day_parts,
    workspace_weekday_hours,
    workspace_minute_day_parts,
    workspace_day_type_day_parts,
    workspace_day_type_weekdays,
    workspace_week_weekdays,
    workspace_minute_day_types,
    workspace_week_day_types,
    workspace_month_day_types,
    workspace_quarter_day_types,
    workspace_season_day_types,
    workspace_half_year_day_types,
    workspace_year_day_types,
    workspace_month_day_day_types,
    workspace_year_day_day_types,
    workspace_year_minutes,
    workspace_half_year_minutes,
    workspace_quarter_minutes,
    workspace_season_minutes,
    workspace_month_minutes,
    workspace_iso_week_minutes,
    workspace_iso_week_hours,
    workspace_iso_week_day_types,
    workspace_iso_week_month_weeks,
    workspace_iso_week_half_years,
    workspace_iso_week_months,
    workspace_iso_week_month_days,
    workspace_iso_week_quarters,
    workspace_iso_week_seasons,
    workspace_month_week_minutes,
    workspace_month_day_minutes,
    workspace_weekday_minutes,
    workspace_day_type_minutes,
    workspace_month_week_day_types,
    workspace_month_day_parts,
    workspace_month_weekdays,
    workspace_quarter_weekdays,
    workspace_season_weekdays,
    workspace_half_year_weekdays,
    workspace_year_weekdays,
    workspace_iso_week_weekdays,
    workspace_month_week_weekdays,
    workspace_month_day_weekdays,
    workspace_year_day_weekdays,
    workspace_minute_weekdays,
    workspace_minute_hours,
    workspace_year_day_parts,
    workspace_quarter_day_parts,
    workspace_season_day_parts,
    workspace_half_year_day_parts,
    workspace_iso_week_day_parts,
    workspace_month_week_day_parts,
    workspace_year_day_day_parts,
    workspace_month_week_hours,
    workspace_month_day_day_parts,
    events,
    event_feed,
    event_calendar,
    event_stats,
    event_domain_overview,
    event_overview,
    exports,
    extension_calendar,
    extension_feed,
    extension_overview,
    extension_stats,
    extension_domain_overview,
    extensions,
    health,
    impact,
    job_feed,
    job_calendar,
    job_domain_overview,
    job_logs,
    job_overview,
    job_queue,
    job_stats,
    jobs,
    lineage_feed,
    lineage_domain_overview,
    lineage_stats,
    lineage_calendar,
    lineage_overview,
    links,
    operation_feed,
    operation_domain_overview,
    operation_overview,
    operation_stats,
    operation_execution_stats,
    operation_job_feed,
    chain_overview,
    pipeline_feed,
    pipeline_calendar,
    pipeline_overview,
    pipeline_stats,
    organization_feed,
    organization_calendar,
    organization_stats,
    organization_domain_overview,
    organization_overview,
    orchestration,
    orchestration_calendar,
    orchestration_feed,
    orchestration_stats,
    orchestration_overview,
    plan_overview,
    run_overview,
    pipelines,
    projects,
    project_feed,
    project_calendar,
    project_stats,
    project_domain_overview,
    project_overview,
    provider_feed,
    provider_overview,
    provider_stats,
    provider_domain_overview,
    providers,
    publish,
    publish_feed,
    publish_stats,
    publish_calendar,
    publish_overview,
    publish_domain_overview,
    retry_feed,
    retry_calendar,
    retry_stats,
    retry_domain_overview,
    retry_overview,
    search,
    search_feed,
    search_calendar,
    search_stats,
    search_domain_overview,
    search_suggest,
    search_overview,
    shots,
    splat,
    tags,
    tag_stats,
    tag_feed,
    tag_calendar,
    tag_domain_overview,
    tag_overview,
    timeline,
    timeline_stats,
    timeline_domain_overview,
    timeline_overview,
    timeline_calendar,
    tree,
    upload_feed,
    upload_calendar,
    upload_overview,
    upload_stats,
    upload_domain_overview,
    uploads,
    user_feed,
    user_calendar,
    user_overview,
    user_stats,
    user_domain_overview,
    membership_feed,
    membership_stats,
    membership_calendar,
    membership_overview,
    membership_domain_overview,
    version_feed,
    version_stats,
    version_calendar,
    version_overview,
    version_domain_overview,
)
from .schemas.common import API_PREFIX, ErrorBody, ErrorDetail, ErrorResponse, HealthResponse
from .storage import create_store

logger = logging.getLogger(__name__)

_HTTP_ERROR_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    410: "gone",
    413: "payload_too_large",
    415: "unsupported_media_type",
    422: "invalid_request",
    429: "rate_limited",
}


def _request_id(request: Request) -> str | None:
    return getattr(request.state, "request_id", None)


def _error_response(
    request: Request,
    *,
    status_code: int,
    code: str,
    message: str,
    details: list[ErrorDetail] | None = None,
) -> JSONResponse:
    response = ErrorResponse(
        error=ErrorBody(
            code=code,
            message=message,
            details=details or [],
            request_id=_request_id(request),
        )
    )
    json_response = JSONResponse(
        status_code=status_code,
        content=response.model_dump(mode="json"),
    )
    # Exception-handler responses bypass the request-id middleware (notably the
    # catch-all 500 handler), so the header is set here for every error path.
    request_id = _request_id(request)
    if request_id:
        json_response.headers["X-Request-ID"] = request_id
    return json_response


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    store = create_store(settings)
    repositories = Repositories.build(store, settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        yield
        store.close()

    app = FastAPI(
        title="Studio Platform API",
        version=APP_VERSION,
        description=(
            "Stable application API for the Professional AI Creative Studio "
            "Platform. Frontend never depends on execution/provider internals."
        ),
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.store = store
    app.state.repositories = repositories

    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.cors_origins),
            allow_credentials=settings.allow_cors_credentials,
            allow_methods=["*"],
            allow_headers=["*"],
            expose_headers=["X-Request-ID"],
        )

    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request.state.request_id = request.headers.get("X-Request-ID") or str(uuid4())
        response = await call_next(request)
        response.headers["X-Request-ID"] = request.state.request_id
        return response

    # --- Error envelope -----------------------------------------------------

    @app.exception_handler(ApiError)
    async def api_error_handler(request: Request, exc: ApiError) -> JSONResponse:
        json_response = JSONResponse(
            status_code=exc.status_code,
            content=exc.to_response(_request_id(request)).model_dump(mode="json"),
        )
        request_id = _request_id(request)
        if request_id:
            json_response.headers["X-Request-ID"] = request_id
        return json_response

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        details: list[ErrorDetail] = []
        for error in exc.errors():
            location = [
                str(part)
                for part in error.get("loc", ())
                if part not in {"body", "query", "path", "header"}
            ]
            details.append(
                ErrorDetail(
                    field=".".join(location) or None,
                    message=error.get("msg", "invalid value"),
                )
            )
        return _error_response(
            request,
            status_code=422,
            code="validation_error",
            message="Request validation failed.",
            details=details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        code = _HTTP_ERROR_CODES.get(exc.status_code, "http_error")
        message = exc.detail if isinstance(exc.detail, str) else str(exc.detail)
        return _error_response(
            request,
            status_code=exc.status_code,
            code=code,
            message=message,
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled API error", exc_info=exc)
        return _error_response(
            request,
            status_code=500,
            code="internal_error",
            message="An internal server error occurred.",
        )

    # --- Routes -------------------------------------------------------------

    # "/operations/stats", "/operations/feed", "/operations/overview",
    # "/operations/{id}/overview", "/operations/{id}/stats" and
    # "/operations/{id}/jobs" must be registered before "/operations/{operation_id}"
    # so the literal paths win over the operation-id-templated one.
    app.include_router(operation_stats.router, prefix=API_PREFIX)
    app.include_router(operation_feed.router, prefix=API_PREFIX)
    # "/operations/overview" is a literal domain dashboard snapshot; register it
    # beside the other operation aggregates so "overview" stays unambiguous
    # against the nested single-operation routes.
    app.include_router(operation_domain_overview.router, prefix=API_PREFIX)
    app.include_router(operation_overview.router, prefix=API_PREFIX)
    app.include_router(operation_execution_stats.router, prefix=API_PREFIX)
    app.include_router(operation_job_feed.router, prefix=API_PREFIX)

    app.include_router(health.router, prefix=API_PREFIX)
    # "/activity/stats" is registered before the activity feed router so the
    # literal stats path is unambiguous against the "/activity" feed path.
    app.include_router(activity_stats.router, prefix=API_PREFIX)
    # "/activity/calendar" is a literal daily-activity path; register it beside
    # the other activity routers so it stays explicit against the feed and the
    # nested single-event view.
    app.include_router(activity_calendar.router, prefix=API_PREFIX)
    # "/activity/overview" is a literal domain dashboard snapshot; register it
    # beside the other activity literals so "overview" stays unambiguous against
    # the "/activity" feed, "/activity/stats" and nested single-event routes.
    app.include_router(activity_domain_overview.router, prefix=API_PREFIX)
    # "/activity/{event_id}/overview" is a nested single-event view; register it
    # beside the activity routers (its literal suffix cannot collide with the
    # "/activity" feed or "/activity/stats" literal paths).
    app.include_router(activity_overview.router, prefix=API_PREFIX)
    app.include_router(activity.router, prefix=API_PREFIX)
    app.include_router(audit.router, prefix=API_PREFIX)
    # "/projects/{project_id}/overview" is a nested single-project view; mount it
    # beside the audit router and before the projects router so its literal
    # suffix stays explicit.
    app.include_router(project_overview.router, prefix=API_PREFIX)
    app.include_router(adapters.router, prefix=API_PREFIX)
    # "/projects/stats" must be registered before "/projects/{project_id}" so
    # the literal path wins over the UUID-templated one.
    app.include_router(project_stats.router, prefix=API_PREFIX)
    # "/projects/feed" is a literal path; register it before the
    # UUID-templated "/projects/{project_id}" route so "feed" is never parsed as
    # a project id.
    app.include_router(project_feed.router, prefix=API_PREFIX)
    # "/projects/overview" is a literal portfolio dashboard snapshot; register it
    # before the UUID-templated "/projects/{project_id}" route so "overview" is
    # never parsed as a project id. It reuses the authoritative stats/feed
    # derivations, so all three views cannot drift.
    app.include_router(project_domain_overview.router, prefix=API_PREFIX)
    # "/projects/calendar" is a literal daily-project path; register it before
    # the UUID-templated "/projects/{project_id}" route so "calendar" is never
    # parsed as a project id.
    app.include_router(project_calendar.router, prefix=API_PREFIX)
    app.include_router(projects.router, prefix=API_PREFIX)
    # "/conversations/stats" must be registered before "/conversations/{id}" so
    # the literal path wins over the UUID-templated one.
    app.include_router(conversation_stats.router, prefix=API_PREFIX)
    # "/conversations/overview" is a literal dashboard snapshot; register it
    # before the UUID-templated "/conversations/{id}" route so "overview" is never
    # parsed as a conversation id. It reuses the authoritative stats/feed
    # derivations, so all three views cannot drift.
    app.include_router(conversation_domain_overview.router, prefix=API_PREFIX)
    # "/conversations/feed" is a literal path; register it before the
    # UUID-templated "/conversations/{conversation_id}" route so "feed" is never
    # parsed as a conversation id.
    app.include_router(conversation_feed.router, prefix=API_PREFIX)
    # "/conversations/calendar" is a literal path; register it beside the other
    # literal conversation siblings so it is never parsed as a conversation id.
    app.include_router(conversation_calendar.router, prefix=API_PREFIX)
    # "/conversations/{id}/overview" is a nested single-conversation view; mount
    # it beside the conversation routers and before the conversations router so
    # its literal suffix stays explicit.
    app.include_router(conversation_overview.router, prefix=API_PREFIX)
    # "/conversations/{conversation_id}/messages/{message_id}/overview" is a
    # nested single-message view; mount it beside the conversation routers and
    # before conversations so its literal suffix stays explicit.
    app.include_router(message_overview.router, prefix=API_PREFIX)
    # "/messages/feed" is a literal top-level path with no templated sibling;
    # mount it beside the conversation routers so its path stays explicit.
    app.include_router(message_feed.router, prefix=API_PREFIX)
    # "/messages/calendar" is a literal top-level path with no templated sibling;
    # mount it beside the message feed so both views stay explicit.
    app.include_router(message_calendar.router, prefix=API_PREFIX)
    # "/messages/stats" is a literal top-level path with no templated sibling;
    # mount it beside the message feed so both views stay explicit.
    app.include_router(message_stats.router, prefix=API_PREFIX)
    # "/messages/overview" is a literal top-level path with no templated sibling;
    # mount it beside the other message aggregates so its path stays explicit.
    app.include_router(message_domain_overview.router, prefix=API_PREFIX)
    app.include_router(conversations.router, prefix=API_PREFIX)
    # "/collaboration/stats" has no templated sibling; register it directly.
    app.include_router(collaboration_stats.router, prefix=API_PREFIX)
    # "/collaboration/feed" is a literal path with no templated sibling; register
    # it beside the collaboration stats router so both views stay explicit.
    app.include_router(collaboration_feed.router, prefix=API_PREFIX)
    # "/collaboration/overview" is a literal domain dashboard snapshot; register
    # it beside the other collaboration literals so "overview" stays unambiguous
    # against the "/collaboration/{signal_key}/overview" nested single-signal route.
    app.include_router(collaboration_domain_overview.router, prefix=API_PREFIX)
    # "/collaboration/calendar" is a literal daily path; register it before the
    # templated "/collaboration/{signal_key}/overview" route so "calendar" is
    # never parsed as a signal key. It reuses the authoritative feed derivation.
    app.include_router(collaboration_calendar.router, prefix=API_PREFIX)
    # "/collaboration/{signal_key}/overview" is a nested single-signal view; mount
    # it beside the other collaboration routers so its literal suffix stays explicit.
    app.include_router(collaboration_overview.router, prefix=API_PREFIX)
    # "/comments/feed" is a literal path; register it before the orchestration
    # router (which owns "/comments") so the feed path stays explicit.
    app.include_router(comment_feed.router, prefix=API_PREFIX)
    # "/comments/calendar" is a literal daily-comment path; register it before the
    # templated "/comments/{comment_id}/overview" route so "calendar" is never
    # parsed as a comment id. It reuses the authoritative comment feed derivation.
    app.include_router(comment_calendar.router, prefix=API_PREFIX)
    # "/comments/stats" is a literal path with no templated sibling; register it
    # alongside the feed router so both comment aggregates stay explicit.
    app.include_router(comment_stats.router, prefix=API_PREFIX)
    # "/comments/overview" is a literal domain-dashboard path; register it before
    # the templated "/comments/{comment_id}/overview" route so "overview" is never
    # parsed as a comment id. It combines the authoritative comment stats/feed.
    app.include_router(comment_domain_overview.router, prefix=API_PREFIX)
    # "/comments/{comment_id}/overview" is a nested single-comment view; mount it
    # beside the comment routers and before the orchestration router (which owns
    # "/comments") so its literal suffix stays explicit.
    app.include_router(comment_overview.router, prefix=API_PREFIX)
    # "/assets/calendar" is a literal daily-asset path; register it before the
    # UUID-templated "/assets/{asset_id}" route so "calendar" is never parsed as
    # an asset id. It reuses the same authoritative feed derivation as the asset
    # views.
    app.include_router(asset_calendar.router, prefix=API_PREFIX)
    # "/assets/stats" must be registered before "/assets/{asset_id}" so the
    # literal path wins over the UUID-templated one.
    app.include_router(asset_stats.router, prefix=API_PREFIX)
    # "/assets/feed" is a literal path; register it before the UUID-templated
    # "/assets/{asset_id}" route so "feed" is never parsed as an asset id.
    app.include_router(asset_feed.router, prefix=API_PREFIX)
    # "/assets/overview" is a literal dashboard snapshot; register it before the
    # UUID-templated "/assets/{asset_id}" route so "overview" is never parsed as
    # an asset id. It reuses the authoritative stats/feed derivations, so the
    # three views cannot drift.
    app.include_router(asset_domain_overview.router, prefix=API_PREFIX)
    # "/assets/{asset_id}/overview" is a nested single-asset view; mount it
    # beside the asset routers and before the assets router so its literal
    # suffix stays explicit.
    app.include_router(asset_overview.router, prefix=API_PREFIX)
    # "/assets/{asset_id}/versions/{version}/overview" is a nested single-version
    # view; mount it beside the asset routers and before assets so its literal
    # suffix stays explicit against "/assets/{asset_id}/versions".
    app.include_router(version_overview.router, prefix=API_PREFIX)
    app.include_router(assets.router, prefix=API_PREFIX)
    # "/uploads/stats" must be registered before "/uploads/{id}" so the literal
    # stats path wins over the upload-id-templated one.
    app.include_router(upload_stats.router, prefix=API_PREFIX)
    # "/uploads/feed" is a literal path; register it before the uploads router so
    # the feed is never parsed as an upload-id-templated path.
    app.include_router(upload_feed.router, prefix=API_PREFIX)
    # "/uploads/calendar" is a literal path; register it before the uploads router.
    app.include_router(upload_calendar.router, prefix=API_PREFIX)
    # "/uploads/overview" is a literal dashboard snapshot; register it beside the
    # other upload aggregates before any templated upload path so "overview" is
    # never parsed as an upload id. It reuses the authoritative stats/feed
    # derivations, so all three views cannot drift.
    app.include_router(upload_domain_overview.router, prefix=API_PREFIX)
    # "/uploads/{id}/overview" is a nested single-upload view; mount it beside the
    # upload routers and before uploads so its literal suffix stays explicit.
    app.include_router(upload_overview.router, prefix=API_PREFIX)
    app.include_router(uploads.router, prefix=API_PREFIX)
    # "/jobs/stats" must be registered before "/jobs/{job_id}" so the literal
    # path wins over the UUID-templated one.
    app.include_router(job_stats.router, prefix=API_PREFIX)
    # "/jobs/overview" is a literal dashboard snapshot; register it before the
    # UUID-templated "/jobs/{job_id}" route so "overview" is never parsed as a
    # job id. It reuses the authoritative stats/feed derivations, so all three
    # views cannot drift.
    app.include_router(job_domain_overview.router, prefix=API_PREFIX)
    # "/jobs/calendar" is a literal daily-job path; register it before the
    # UUID-templated "/jobs/{job_id}" route so "calendar" is never parsed as a
    # job id. It reuses the same authoritative feed derivation as the jobs views.
    app.include_router(job_calendar.router, prefix=API_PREFIX)
    # "/jobs/{job_id}/logs" is a nested log view; mount it beside the job
    # routers (before jobs) so the log path stays explicit.
    app.include_router(job_logs.router, prefix=API_PREFIX)
    # "/jobs/queue" is a literal path; register it before the UUID-templated
    # "/jobs/{job_id}" route so "queue" is never parsed as a job id.
    app.include_router(job_queue.router, prefix=API_PREFIX)
    # "/jobs/feed" is a literal path; register it before the UUID-templated
    # "/jobs/{job_id}" route so "feed" is never parsed as a job id.
    app.include_router(job_feed.router, prefix=API_PREFIX)
    # "/jobs/{job_id}/overview" is a nested single-job view; mount it beside the
    # job routers and before jobs so its literal suffix stays explicit.
    app.include_router(job_overview.router, prefix=API_PREFIX)
    app.include_router(jobs.router, prefix=API_PREFIX)
    # "/providers/stats" and "/providers/feed" must be registered before
    # "/providers/{provider_id}" so the literal paths win over the dynamic one.
    app.include_router(provider_stats.router, prefix=API_PREFIX)
    app.include_router(provider_feed.router, prefix=API_PREFIX)
    # "/providers/overview" is a literal dashboard path; register it before
    # "/providers/{provider_id}" so "overview" is never parsed as a provider id.
    app.include_router(provider_domain_overview.router, prefix=API_PREFIX)
    # "/providers/{provider_id}/overview" is a nested single-provider view; mount
    # it beside the provider routers and before providers so its literal suffix
    # stays explicit.
    app.include_router(provider_overview.router, prefix=API_PREFIX)
    # "/capabilities/stats" is a literal aggregate path; register it before the
    # capability overview and discovery routes so "stats" is never parsed as an
    # operation id.
    app.include_router(capability_stats.router, prefix=API_PREFIX)
    # "/capabilities/feed" is a literal path; register it before the capability
    # overview route so "feed" is never parsed as an operation id.
    app.include_router(capability_feed.router, prefix=API_PREFIX)
    # "/capabilities/overview" is a literal dashboard path; register it before the
    # nested "/capabilities/{operation_id}/overview" route so it wins explicitly.
    app.include_router(capability_domain_overview.router, prefix=API_PREFIX)
    # "/capabilities/{operation_id}/overview" is a nested single-capability view;
    # mount it beside the provider routers so its literal suffix stays explicit
    # against the "/capabilities" discovery endpoint in providers.router.
    app.include_router(capability_overview.router, prefix=API_PREFIX)
    app.include_router(providers.router, prefix=API_PREFIX)
    # "/retries/feed", "/retries/calendar" and "/retries/stats" have no templated
    # sibling; register them directly to keep all three retry paths explicit. The
    # calendar reuses the authoritative feed derivation, so the two cannot drift.
    app.include_router(retry_feed.router, prefix=API_PREFIX)
    app.include_router(retry_calendar.router, prefix=API_PREFIX)
    app.include_router(retry_stats.router, prefix=API_PREFIX)
    # "/retries/overview" is a literal dashboard path; register it before the
    # nested "/retries/{job_id}/overview" route so it wins explicitly.
    app.include_router(retry_domain_overview.router, prefix=API_PREFIX)
    # "/retries/{job_id}/overview" is a nested single-retry view; mount it beside
    # the other retry routers so its literal suffix stays explicit.
    app.include_router(retry_overview.router, prefix=API_PREFIX)
    # "/orchestration/feed", "/orchestration/calendar" and
    # "/orchestration/stats" have no templated sibling at that segment; register
    # them before the orchestration router so both aggregate/feed/calendar paths
    # stay explicit. The calendar reuses the authoritative feed derivation, so
    # the two cannot drift.
    app.include_router(orchestration_feed.router, prefix=API_PREFIX)
    app.include_router(orchestration_calendar.router, prefix=API_PREFIX)
    app.include_router(orchestration_stats.router, prefix=API_PREFIX)
    # "/orchestration/overview" is a literal dashboard snapshot; register it with
    # the other aggregate orchestration paths so it stays explicit. It reuses the
    # authoritative stats/feed derivations, so all three views cannot drift.
    app.include_router(orchestration_overview.router, prefix=API_PREFIX)
    # "/orchestration/plans/{id}/overview" is a nested single-plan view; mount
    # it beside the other orchestration routers and before orchestration so its
    # literal suffix stays explicit.
    app.include_router(plan_overview.router, prefix=API_PREFIX)
    # "/orchestration/runs/{id}/overview" is a nested single-run view; mount it
    # beside the other orchestration routers and before orchestration so its
    # literal suffix stays explicit.
    app.include_router(run_overview.router, prefix=API_PREFIX)
    app.include_router(orchestration.router, prefix=API_PREFIX)
    # "/events/feed", "/events/calendar" and "/events/stats" have no templated
    # sibling at that segment; register them before the events stream router to
    # keep all aggregate/feed/calendar paths explicit.
    app.include_router(event_feed.router, prefix=API_PREFIX)
    app.include_router(event_calendar.router, prefix=API_PREFIX)
    app.include_router(event_stats.router, prefix=API_PREFIX)
    # "/events/overview" is a literal domain dashboard snapshot with no templated
    # sibling; register it beside the other event aggregates so "overview" stays
    # unambiguous against the nested single-event routes.
    app.include_router(event_domain_overview.router, prefix=API_PREFIX)
    # "/jobs/{job_id}/events/{seq}/overview" is a nested single-event view; mount
    # it beside the other event routers and before events so its literal suffix
    # stays explicit and cannot collide with the stream/polling paths.
    app.include_router(event_overview.router, prefix=API_PREFIX)
    app.include_router(events.router, prefix=API_PREFIX)
    # "/orgs/stats", "/orgs/feed" and "/orgs/calendar" must be registered before
    # "/orgs/{org_id}" in auth.router so the literal paths win over the
    # UUID-templated one.
    app.include_router(organization_stats.router, prefix=API_PREFIX)
    app.include_router(organization_feed.router, prefix=API_PREFIX)
    app.include_router(organization_calendar.router, prefix=API_PREFIX)
    # "/orgs/overview" is a literal organization dashboard snapshot; register it
    # with the other organization aggregates and before auth.router's
    # "/orgs/{org_id}" so "overview" is never parsed as an org id. It reuses the
    # authoritative stats/feed derivations, so all three views cannot drift.
    app.include_router(organization_domain_overview.router, prefix=API_PREFIX)
    # "/orgs/{org_id}/overview" is a nested single-organization view; mount it
    # beside the organization routers and before auth.router so its literal
    # suffix stays explicit.
    app.include_router(organization_overview.router, prefix=API_PREFIX)
    # "/users/feed", "/users/stats", "/users/calendar" and "/users/overview"
    # are literal paths; register them before the single-user overview router
    # so all stay explicit.
    app.include_router(user_feed.router, prefix=API_PREFIX)
    app.include_router(user_stats.router, prefix=API_PREFIX)
    app.include_router(user_calendar.router, prefix=API_PREFIX)
    app.include_router(user_domain_overview.router, prefix=API_PREFIX)
    # "/users/{user_id}/overview" is a nested single-user profile view; mount it
    # beside the auth/organization routers so its literal suffix stays explicit.
    app.include_router(user_overview.router, prefix=API_PREFIX)
    # "/memberships/feed" is a literal top-level path with no templated sibling;
    # register it beside the membership routers so its path stays explicit.
    app.include_router(membership_feed.router, prefix=API_PREFIX)
    # "/memberships/stats" is a literal top-level path; register it beside the
    # membership feed router so its path stays explicit.
    app.include_router(membership_stats.router, prefix=API_PREFIX)
    # "/memberships/calendar" is a literal top-level daily-membership path;
    # register it beside the other membership routers so its path stays explicit.
    app.include_router(membership_calendar.router, prefix=API_PREFIX)
    # "/memberships/overview" is a literal top-level dashboard path; register it
    # beside the other membership routers so its path stays explicit.
    app.include_router(membership_domain_overview.router, prefix=API_PREFIX)
    # "/orgs/{org_id}/members/{user_id}/overview" is a nested single-membership
    # view; mount it beside the auth/organization routers so its literal suffix
    # stays explicit.
    app.include_router(membership_overview.router, prefix=API_PREFIX)
    app.include_router(auth.router, prefix=API_PREFIX)
    # "/extensions/calendar", "/extensions/stats" and "/extensions/feed" must be
    # registered before "/extensions/{extension_id}" so the literal paths win
    # over the UUID-templated one.
    app.include_router(extension_calendar.router, prefix=API_PREFIX)
    app.include_router(extension_feed.router, prefix=API_PREFIX)
    app.include_router(extension_stats.router, prefix=API_PREFIX)
    # "/extensions/overview" is a literal dashboard snapshot; register it before
    # "/extensions/{extension_id}" so "overview" is never parsed as an extension
    # id. It reuses the authoritative stats/feed derivations, so all three views
    # cannot drift.
    app.include_router(extension_domain_overview.router, prefix=API_PREFIX)
    # "/extensions/{extension_id}/overview" is a nested single-extension view;
    # mount it beside the extension routers and before extensions so its literal
    # suffix stays explicit.
    app.include_router(extension_overview.router, prefix=API_PREFIX)
    app.include_router(extensions.router, prefix=API_PREFIX)
    app.include_router(tree.router, prefix=API_PREFIX)
    # "/publishes/stats", "/publishes/calendar" and "/publishes" are literal
    # paths with no single-segment templated sibling; register them directly so
    # the publish stats/feed/daily views stay explicit. The calendar reuses the
    # authoritative feed derivation, so the three views cannot drift.
    app.include_router(publish_stats.router, prefix=API_PREFIX)
    app.include_router(publish_feed.router, prefix=API_PREFIX)
    # "/publishes/overview" is a literal dashboard snapshot; register it with the
    # other publish aggregates before any templated publish path so "overview" is
    # never parsed as an asset id. It reuses the authoritative stats/feed
    # derivations, so all three views cannot drift.
    app.include_router(publish_domain_overview.router, prefix=API_PREFIX)
    app.include_router(publish_calendar.router, prefix=API_PREFIX)
    # "/publishes/{asset_id}/overview" is a nested single-publish view; mount it
    # beside the other publish routers and before publish so its literal suffix
    # stays explicit.
    app.include_router(publish_overview.router, prefix=API_PREFIX)
    app.include_router(publish.router, prefix=API_PREFIX)
    app.include_router(links.router, prefix=API_PREFIX)
    # "/pipelines/stats", "/pipelines/feed", "/pipelines/calendar" and
    # "/pipelines/overview" are literal paths; register them before the chain
    # routers so they are unambiguous against the "/pipelines/{kind}/{chain_id}"
    # detail routes. The calendar and overview reuse the authoritative feed/stats
    # derivations, so they cannot drift from them.
    app.include_router(pipeline_feed.router, prefix=API_PREFIX)
    app.include_router(pipeline_calendar.router, prefix=API_PREFIX)
    app.include_router(pipeline_overview.router, prefix=API_PREFIX)
    app.include_router(pipeline_stats.router, prefix=API_PREFIX)
    # "/pipelines/{chain_id}/overview" is a nested single-chain view; mount it
    # beside the other pipeline routers so the literal feed/stats paths still win.
    app.include_router(chain_overview.router, prefix=API_PREFIX)
    app.include_router(pipelines.router, prefix=API_PREFIX)
    app.include_router(shots.router, prefix=API_PREFIX)
    app.include_router(splat.router, prefix=API_PREFIX)
    app.include_router(exports.router, prefix=API_PREFIX)
    # Register the literal "/search/feed", "/search/calendar", "/search/stats"
    # and "/search/suggest" before the search router to keep those paths explicit
    # against the "/search" query endpoint. The calendar reuses the authoritative
    # feed derivation, so the calendar, feed and stats cannot drift.
    app.include_router(search_feed.router, prefix=API_PREFIX)
    app.include_router(search_calendar.router, prefix=API_PREFIX)
    app.include_router(search_stats.router, prefix=API_PREFIX)
    # "/search/overview" is a literal dashboard path; register it with the other
    # aggregate search paths (before the search router) so it stays explicit. It
    # reuses the authoritative stats/feed derivations, so all three views cannot
    # drift.
    app.include_router(search_domain_overview.router, prefix=API_PREFIX)
    app.include_router(search_suggest.router, prefix=API_PREFIX)
    # "/search/{kind}/{id}/overview" is a nested single-document view; mount it
    # beside the other search routers so the literal feed/stats paths stay explicit.
    app.include_router(search_overview.router, prefix=API_PREFIX)
    app.include_router(search.router, prefix=API_PREFIX)
    app.include_router(dashboard.router, prefix=API_PREFIX)
    # "/workspace/health" is a literal readiness snapshot derived from the same
    # authoritative stores as the dashboard; mount it beside that snapshot.
    app.include_router(workspace_health.router, prefix=API_PREFIX)
    # "/workspace/overview" is a literal command-center snapshot combining the
    # dashboard/health/activity views (no second index); mount it beside health.
    app.include_router(workspace_overview.router, prefix=API_PREFIX)
    # "/workspace/projects" is a literal per-project board reusing the canonical
    # project-overview/health views; mount it beside the other workspace snapshots.
    app.include_router(workspace_projects.router, prefix=API_PREFIX)
    # "/workspace/assets" is a literal per-asset board reusing the canonical
    # single-asset overview view; mount it beside the other workspace snapshots.
    app.include_router(workspace_assets.router, prefix=API_PREFIX)
    # "/workspace/jobs" is a literal per-job board reusing the canonical
    # single-job overview view; mount it beside the other workspace snapshots.
    app.include_router(workspace_jobs.router, prefix=API_PREFIX)
    # "/workspace/conversations" is a literal per-conversation board reusing the
    # canonical single-conversation overview view; mount it beside the others.
    app.include_router(workspace_conversations.router, prefix=API_PREFIX)
    # "/workspace/comments" is a literal per-comment board reusing the canonical
    # single-comment overview view; mount it beside the other workspace boards.
    app.include_router(workspace_comments.router, prefix=API_PREFIX)
    # "/workspace/uploads" is a literal per-ticket board reusing the canonical
    # single-upload overview view; mount it beside the other workspace boards.
    app.include_router(workspace_uploads.router, prefix=API_PREFIX)
    # "/workspace/publishes" is a literal per-publication board reusing the
    # canonical single-publish overview view; mount it beside the other boards.
    app.include_router(workspace_publishes.router, prefix=API_PREFIX)
    # "/workspace/events" is a literal per-event board reusing the canonical
    # single-event overview view; mount it beside the other workspace boards.
    app.include_router(workspace_events.router, prefix=API_PREFIX)
    # "/workspace/versions" is a literal per-version board reusing the canonical
    # single-version overview view; mount it beside the other workspace boards.
    app.include_router(workspace_versions.router, prefix=API_PREFIX)
    # "/workspace/lineage" is a literal per-relationship board reusing the canonical
    # single-relationship overview view; mount it beside the other workspace boards.
    app.include_router(workspace_lineage.router, prefix=API_PREFIX)
    # "/workspace/activity" is a literal per-event board reusing the canonical
    # single-activity overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_activity.router, prefix=API_PREFIX)
    # "/workspace/messages" is a literal per-message board reusing the canonical
    # single-message overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_messages.router, prefix=API_PREFIX)
    # "/workspace/retries" is a literal per-retried-job board reusing the canonical
    # single-retry overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_retries.router, prefix=API_PREFIX)
    # "/workspace/extensions" is a literal per-extension board reusing the canonical
    # single-extension overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_extensions.router, prefix=API_PREFIX)
    # "/workspace/providers" is a literal per-provider board reusing the canonical
    # single-provider overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_providers.router, prefix=API_PREFIX)
    # "/workspace/capabilities" is a literal per-capability board reusing the
    # canonical capability feed/overview/stats derivations; mount it beside the
    # other workspace boards.
    app.include_router(workspace_capabilities.router, prefix=API_PREFIX)
    # "/workspace/operations" is a literal per-operation board reusing the
    # canonical operation feed/overview/stats derivations; mount it beside the
    # other workspace boards.
    app.include_router(workspace_operations.router, prefix=API_PREFIX)
    # "/workspace/pipelines" is a literal per-chain board reusing the canonical
    # pipeline feed/overview/stats derivations; mount it beside the other boards.
    app.include_router(workspace_pipelines.router, prefix=API_PREFIX)
    # "/workspace/tags" is a literal per-tag board reusing the canonical
    # tag feed/overview/stats derivations; mount it beside the other boards.
    app.include_router(workspace_tags.router, prefix=API_PREFIX)
    # "/workspace/users" is a literal per-user board reusing the canonical
    # single-user overview derivation; mount it beside the other workspace boards.
    app.include_router(workspace_users.router, prefix=API_PREFIX)
    # "/workspace/organizations" is a literal per-organization board reusing the
    # canonical single-organization overview derivation; mount it beside the
    # other workspace boards.
    app.include_router(workspace_organizations.router, prefix=API_PREFIX)
    # "/workspace/memberships" is a literal per-membership board reusing the
    # canonical feed/stats/overview derivations; mount it beside the other boards.
    app.include_router(workspace_memberships.router, prefix=API_PREFIX)
    # "/workspace/search" is a literal per-document board reusing the canonical
    # search feed/stats/overview derivations; mount it beside the other boards.
    app.include_router(workspace_search.router, prefix=API_PREFIX)
    # "/workspace/collaboration" is a literal per-signal board reusing the
    # canonical collaboration feed/stats/overview derivations; mount it beside the
    # other boards.
    app.include_router(workspace_collaboration.router, prefix=API_PREFIX)
    # "/workspace/timeline" is a literal per-entry board reusing the canonical
    # timeline feed/stats/overview derivations; mount it beside the other boards.
    app.include_router(workspace_timeline.router, prefix=API_PREFIX)
    # "/workspace/orchestration" is a literal per-entry board reusing the canonical
    # orchestration feed/stats and single-entry plan/run overview derivations;
    # mount it beside the other workspace boards.
    app.include_router(workspace_orchestration.router, prefix=API_PREFIX)
    # "/workspace/calendar" is a literal cross-domain daily-activity snapshot
    # aggregating the canonical per-domain calendars; mount it beside the other
    # workspace snapshots so the path stays explicit.
    app.include_router(workspace_calendar.router, prefix=API_PREFIX)
    # "/workspace/stats" is a literal cross-domain headline-count rollup that
    # aggregates the canonical per-domain stats derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_stats.router, prefix=API_PREFIX)
    # "/workspace/domains" is a literal cross-domain size/activity directory that
    # reuses the canonical per-domain stats + calendar derivations; mount it beside
    # the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_domains.router, prefix=API_PREFIX)
    # "/workspace/feeds" is a literal cross-domain feed-size/recency directory
    # that reuses the canonical per-domain feed + calendar derivations; mount it
    # beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_feeds.router, prefix=API_PREFIX)
    # "/workspace/peaks" is a literal cross-domain calendar-peak directory that
    # reuses the canonical per-domain calendar derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_peaks.router, prefix=API_PREFIX)
    # "/workspace/trends" is a literal cross-domain activity-trend directory that
    # reuses the canonical per-domain calendar derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_trends.router, prefix=API_PREFIX)
    # "/workspace/streaks" is a literal cross-domain activity-streak directory that
    # reuses the canonical per-domain calendar derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_streaks.router, prefix=API_PREFIX)
    # "/workspace/weekdays" is a literal cross-domain weekday-profile directory
    # that reuses the canonical per-domain calendar derivations; mount it beside
    # the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_weekdays.router, prefix=API_PREFIX)
    # "/workspace/months" is a literal cross-domain month-profile directory that
    # reuses the canonical per-domain calendar derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_months.router, prefix=API_PREFIX)
    # "/workspace/quarters" is a literal cross-domain quarter-profile directory
    # that reuses the canonical per-domain calendar derivations; mount it beside
    # the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_quarters.router, prefix=API_PREFIX)
    # "/workspace/years" is a literal cross-domain year-profile directory that
    # reuses the canonical per-domain calendar derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_years.router, prefix=API_PREFIX)
    # "/workspace/month-days" is a literal cross-domain day-of-month profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_month_days.router, prefix=API_PREFIX)
    # "/workspace/year-days" is a literal cross-domain day-of-year profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_year_days.router, prefix=API_PREFIX)
    # "/workspace/weeks" is a literal cross-domain ISO week-of-year profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_weeks.router, prefix=API_PREFIX)
    # "/workspace/month-weeks" is a literal cross-domain week-of-month profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_month_weeks.router, prefix=API_PREFIX)
    # "/workspace/half-years" is a literal cross-domain half-year profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_half_years.router, prefix=API_PREFIX)
    # "/workspace/seasons" is a literal cross-domain season profile directory
    # that reuses the canonical per-domain calendar derivations; mount it beside
    # the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_seasons.router, prefix=API_PREFIX)
    # "/workspace/day-types" is a literal cross-domain weekday/weekend profile
    # directory that reuses the canonical per-domain calendar derivations; mount
    # it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_day_types.router, prefix=API_PREFIX)
    # "/workspace/hours" is a literal cross-domain hour-of-day profile directory
    # that reuses the canonical per-domain feed derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_hours.router, prefix=API_PREFIX)
    # "/workspace/day-parts" is a literal cross-domain 6-hour UTC day-part
    # directory that reuses the canonical per-domain feed derivations; mount it
    # beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_day_parts.router, prefix=API_PREFIX)
    # "/workspace/minutes" is a literal cross-domain minute-of-hour profile
    # directory that reuses the canonical per-domain feed derivations; mount it
    # beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_minutes.router, prefix=API_PREFIX)
    # "/workspace/week-hours" is a literal cross-domain Monday-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_week_hours.router, prefix=API_PREFIX)
    # "/workspace/month-hours" is a literal cross-domain January-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_month_hours.router, prefix=API_PREFIX)
    # "/workspace/quarter-hours" is a literal cross-domain Q1-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_quarter_hours.router, prefix=API_PREFIX)
    # "/workspace/year-hours" is a literal cross-domain y0-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_year_hours.router, prefix=API_PREFIX)
    # "/workspace/month-day-hours" is a literal cross-domain d01-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_month_day_hours.router, prefix=API_PREFIX)
    # "/workspace/year-week-hours" is a literal cross-domain w01-first × UTC-hour
    # heatmap directory that reuses the canonical per-domain feed derivations;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_year_week_hours.router, prefix=API_PREFIX)
    # "/workspace/season-hours" is a literal cross-domain spring-first × UTC-hour
    # heatmap directory (meteorological seasons, distinct from calendar quarters)
    # that reuses the canonical per-domain feed derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_season_hours.router, prefix=API_PREFIX)
    # "/workspace/half-year-hours" is a literal cross-domain h1-first × UTC-hour
    # heatmap directory (whole-month halves, distinct from calendar quarters)
    # that reuses the canonical per-domain feed derivations; mount it beside the
    # other workspace snapshots so the path stays explicit.
    app.include_router(workspace_half_year_hours.router, prefix=API_PREFIX)
    # "/workspace/year-day-hours" is a literal cross-domain d001-first × UTC-hour
    # heatmap directory (leap-day aware via tm_yday) that reuses the canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_year_day_hours.router, prefix=API_PREFIX)
    # "/workspace/day-type-hours" is a literal cross-domain weekday/weekend ×
    # UTC-hour heatmap directory that reuses the canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_day_type_hours.router, prefix=API_PREFIX)
    # "/workspace/day-part-hours" is a literal cross-domain night/morning/
    # afternoon/evening × UTC-hour heatmap directory that reuses the canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_day_part_hours.router, prefix=API_PREFIX)
    # "/workspace/weekday-day-parts" is a literal cross-domain Monday-first
    # weekday × day-part planning directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_weekday_day_parts.router, prefix=API_PREFIX)
    # "/workspace/weekday-hours" is a literal cross-domain Monday-first weekday ×
    # UTC-hour planning heatmap that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_weekday_hours.router, prefix=API_PREFIX)
    # "/workspace/minute-day-parts" is a literal cross-domain minute-of-hour ×
    # 6-hour day-part directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_minute_day_parts.router, prefix=API_PREFIX)
    # "/workspace/day-type-day-parts" is a literal cross-domain weekday/weekend ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_day_type_day_parts.router, prefix=API_PREFIX)
    # "/workspace/day-type-weekdays" is a literal cross-domain weekday/weekend ×
    # Monday-first weekday directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_day_type_weekdays.router, prefix=API_PREFIX)
    # "/workspace/week-weekdays" is a literal cross-domain w01-first ISO week ×
    # Monday-first weekday directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_week_weekdays.router, prefix=API_PREFIX)
    # "/workspace/minute-day-types" is a literal cross-domain UTC minute-of-hour ×
    # weekday/weekend directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_minute_day_types.router, prefix=API_PREFIX)
    # "/workspace/week-day-types" is a literal cross-domain w01-first ISO week ×
    # weekday/weekend directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_week_day_types.router, prefix=API_PREFIX)
    # "/workspace/month-day-types" is a literal cross-domain January-first month ×
    # weekday/weekend directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_month_day_types.router, prefix=API_PREFIX)
    # "/workspace/quarter-day-types" is a literal cross-domain Q1-first calendar
    # quarter × weekday/weekend directory that reuses the same canonical per-domain
    # feed derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_quarter_day_types.router, prefix=API_PREFIX)
    # "/workspace/season-day-types" is a literal cross-domain spring-first
    # meteorological season × weekday/weekend directory that reuses the same
    # canonical per-domain feed derivations; mount it beside the other workspace
    # snapshots so the path stays explicit.
    app.include_router(workspace_season_day_types.router, prefix=API_PREFIX)
    # "/workspace/half-year-day-types" is a literal cross-domain h1-first
    # half-year × weekday/weekend directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_half_year_day_types.router, prefix=API_PREFIX)
    # "/workspace/year-day-types" is a literal cross-domain y0-first relative-year
    # × weekday/weekend directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_year_day_types.router, prefix=API_PREFIX)
    # "/workspace/month-day-day-types" is a literal cross-domain d01-first
    # day-of-month × weekday/weekend directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_month_day_day_types.router, prefix=API_PREFIX)
    # "/workspace/year-day-day-types" is a literal cross-domain d001-first
    # day-of-year × weekday/weekend directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_year_day_day_types.router, prefix=API_PREFIX)
    # "/workspace/year-minutes" is a literal cross-domain y0-first relative-year
    # × UTC minute-of-hour directory that reuses the same canonical per-domain
    # feed derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_year_minutes.router, prefix=API_PREFIX)
    # "/workspace/half-year-minutes" is a literal cross-domain h1-first half-year
    # × UTC minute-of-hour directory that reuses the same canonical per-domain
    # feed derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_half_year_minutes.router, prefix=API_PREFIX)
    # "/workspace/quarter-minutes" is a literal cross-domain q1-first calendar
    # quarter × UTC minute-of-hour directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_quarter_minutes.router, prefix=API_PREFIX)
    # "/workspace/season-minutes" is a literal cross-domain spring-first
    # meteorological season × UTC minute-of-hour directory reusing the same
    # canonical per-domain feed derivations; mount it beside the other workspace
    # snapshots so the path stays explicit.
    app.include_router(workspace_season_minutes.router, prefix=API_PREFIX)
    # "/workspace/month-minutes" is a literal cross-domain January-first month ×
    # UTC minute-of-hour directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_month_minutes.router, prefix=API_PREFIX)
    # "/workspace/iso-week-minutes" is a literal cross-domain ISO week-of-year ×
    # UTC minute-of-hour directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_iso_week_minutes.router, prefix=API_PREFIX)
    # "/workspace/iso-week-hours" is a literal cross-domain ISO week-of-year ×
    # UTC hour-of-day directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_iso_week_hours.router, prefix=API_PREFIX)
    # "/workspace/iso-week-day-types" is a literal cross-domain ISO week-of-year ×
    # weekday/weekend directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_iso_week_day_types.router, prefix=API_PREFIX)
    # "/workspace/iso-week-month-weeks" is a literal cross-domain w01-first ISO
    # week-of-year × wk1-first week-of-month directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_iso_week_month_weeks.router, prefix=API_PREFIX)
    # "/workspace/iso-week-months" is a literal cross-domain w01-first ISO
    # week-of-year × jan-first calendar-month directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_iso_week_months.router, prefix=API_PREFIX)
    # "/workspace/iso-week-month-days" is a literal cross-domain w01-first ISO
    # week-of-year × d01-first day-of-month directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_iso_week_month_days.router, prefix=API_PREFIX)
    # "/workspace/iso-week-quarters" is a literal cross-domain w01-first ISO
    # week-of-year × q1-first calendar-quarter directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_iso_week_quarters.router, prefix=API_PREFIX)
    # "/workspace/iso-week-half-years" is a literal cross-domain w01-first ISO
    # week-of-year × h1-first calendar half-year directory reusing the same
    # canonical per-domain feed derivations; mount it beside the other workspace
    # snapshots so the path stays explicit.
    app.include_router(workspace_iso_week_half_years.router, prefix=API_PREFIX)
    # "/workspace/iso-week-seasons" is a literal cross-domain w01-first ISO
    # week-of-year × spring-first meteorological-season directory reusing the same
    # canonical per-domain feed derivations; mount it beside the other workspace
    # snapshots so the path stays explicit.
    app.include_router(workspace_iso_week_seasons.router, prefix=API_PREFIX)
    # "/workspace/month-week-minutes" is a literal cross-domain wk1-first
    # week-of-month × UTC minute-of-hour directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_month_week_minutes.router, prefix=API_PREFIX)
    # "/workspace/month-day-minutes" is a literal cross-domain d01-first day-of-month
    # × UTC minute-of-hour directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_month_day_minutes.router, prefix=API_PREFIX)
    # "/workspace/weekday-minutes" is a literal cross-domain Monday-first weekday
    # × UTC minute-of-hour directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_weekday_minutes.router, prefix=API_PREFIX)
    # "/workspace/day-type-minutes" is a literal cross-domain weekday/weekend ×
    # UTC minute-of-hour directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_day_type_minutes.router, prefix=API_PREFIX)
    # "/workspace/month-week-day-types" is a literal cross-domain wk1-first
    # week-of-month × weekday/weekend directory that reuses the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_month_week_day_types.router, prefix=API_PREFIX)
    # "/workspace/month-day-parts" is a literal cross-domain January-first month ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_month_day_parts.router, prefix=API_PREFIX)
    # "/workspace/month-weekdays" is a literal cross-domain January-first month ×
    # Monday-first weekday directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_month_weekdays.router, prefix=API_PREFIX)
    # "/workspace/quarter-weekdays" is a literal cross-domain Q1-first calendar
    # quarter × Monday-first weekday directory reusing the same canonical feeds;
    # mount it beside the other workspace snapshots so the path stays explicit.
    app.include_router(workspace_quarter_weekdays.router, prefix=API_PREFIX)
    # "/workspace/season-weekdays" is a literal cross-domain spring-first
    # meteorological season × Monday-first weekday directory reusing the same
    # canonical per-domain feed derivations; mount it beside the other workspace
    # snapshots so the path stays explicit.
    app.include_router(workspace_season_weekdays.router, prefix=API_PREFIX)
    # "/workspace/half-year-weekdays" is a literal cross-domain h1-first
    # half-year × Monday-first weekday directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_half_year_weekdays.router, prefix=API_PREFIX)
    # "/workspace/year-weekdays" is a literal cross-domain y0-first relative-year
    # × Monday-first weekday directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path stays
    # explicit.
    app.include_router(workspace_year_weekdays.router, prefix=API_PREFIX)
    # "/workspace/iso-week-weekdays" is a literal cross-domain w01-first ISO
    # week-of-year × Monday-first weekday directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_iso_week_weekdays.router, prefix=API_PREFIX)
    # "/workspace/month-week-weekdays" is a literal cross-domain wk1-first
    # week-of-month × Monday-first weekday directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_month_week_weekdays.router, prefix=API_PREFIX)
    # "/workspace/month-day-weekdays" is a literal cross-domain d01-first
    # day-of-month × Monday-first weekday directory reusing the same canonical
    # per-domain feed derivations; mount it beside the other workspace snapshots
    # so the path stays explicit.
    app.include_router(workspace_month_day_weekdays.router, prefix=API_PREFIX)
    # "/workspace/year-day-weekdays" is a literal cross-domain day-of-year ×
    # Monday-first weekday directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_year_day_weekdays.router, prefix=API_PREFIX)
    # "/workspace/minute-weekdays" is a literal cross-domain UTC-minute ×
    # Monday-first weekday directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_minute_weekdays.router, prefix=API_PREFIX)
    # "/workspace/minute-hours" is a literal cross-domain UTC-minute × UTC-hour
    # time-of-day directory reusing the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_minute_hours.router, prefix=API_PREFIX)
    # "/workspace/year-day-parts" is a literal cross-domain relative-year ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_year_day_parts.router, prefix=API_PREFIX)
    # "/workspace/quarter-day-parts" is a literal cross-domain calendar-quarter ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_quarter_day_parts.router, prefix=API_PREFIX)
    # "/workspace/season-day-parts" is a literal cross-domain meteorological-season ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_season_day_parts.router, prefix=API_PREFIX)
    # "/workspace/half-year-day-parts" is a literal cross-domain first/second-half ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_half_year_day_parts.router, prefix=API_PREFIX)
    # "/workspace/iso-week-day-parts" is a literal cross-domain ISO-week ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_iso_week_day_parts.router, prefix=API_PREFIX)
    # "/workspace/month-week-day-parts" is a literal cross-domain week-of-month ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_month_week_day_parts.router, prefix=API_PREFIX)
    # "/workspace/year-day-day-parts" is a literal cross-domain day-of-year ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_year_day_day_parts.router, prefix=API_PREFIX)
    # "/workspace/month-week-hours" is a literal cross-domain week-of-month ×
    # UTC-hour planning heatmap that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_month_week_hours.router, prefix=API_PREFIX)
    # "/workspace/month-day-day-parts" is a literal cross-domain day-of-month ×
    # day-part planning directory that reuses the same canonical per-domain feed
    # derivations; mount it beside the other workspace snapshots so the path
    # stays explicit.
    app.include_router(workspace_month_day_day_parts.router, prefix=API_PREFIX)
    # "/timeline/stats" is a literal aggregate path; register it beside the
    # timeline feed so the snapshot stays explicit against the stream endpoint.
    app.include_router(timeline_stats.router, prefix=API_PREFIX)
    # "/timeline/overview" is a literal dashboard snapshot reusing the stats/feed
    # derivations; register it beside the other timeline aggregates so all three
    # views cannot drift. Its single segment cannot be captured by "/timeline".
    app.include_router(timeline_domain_overview.router, prefix=API_PREFIX)
    # "/timeline" is a literal top-level path with no templated sibling; mount
    # it directly to keep the unified cross-domain stream explicit.
    app.include_router(timeline.router, prefix=API_PREFIX)
    # "/timeline/calendar" is a literal daily-activity path; register it beside
    # the stream/aggregate routers so it stays explicit against the nested view.
    app.include_router(timeline_calendar.router, prefix=API_PREFIX)
    # "/timeline/{entry_key}/overview" is a nested single-entry view; mount it
    # beside the stream/aggregate routers so the literal paths stay explicit.
    app.include_router(timeline_overview.router, prefix=API_PREFIX)
    app.include_router(tag_stats.router, prefix=API_PREFIX)
    app.include_router(tags.router, prefix=API_PREFIX)
    # Register the literal "/tags/feed" before the nested single-tag overview so
    # its path stays explicit against the other tag views.
    app.include_router(tag_feed.router, prefix=API_PREFIX)
    # "/tags/calendar" is a literal daily-tag path derived from the same feed;
    # register it beside the other tag literals so "calendar" is never parsed as
    # a tag value. The calendar reuses the feed derivation, so it cannot drift.
    app.include_router(tag_calendar.router, prefix=API_PREFIX)
    # "/tags/overview" is a literal dashboard snapshot reusing the stats/feed
    # derivations; register it beside the other tag aggregates so all three
    # views cannot drift. Its single segment cannot be captured by "/tags".
    app.include_router(tag_domain_overview.router, prefix=API_PREFIX)
    # "/tags/{tag}/overview" is a nested single-tag view; mount it beside the
    # tag facet router so its literal suffix stays explicit against "/tags".
    app.include_router(tag_overview.router, prefix=API_PREFIX)
    app.include_router(impact.router, prefix=API_PREFIX)
    # "/lineage/feed", "/lineage/stats" and "/lineage/calendar" are literal paths
    # with no templated sibling; register them directly to keep all lineage paths
    # explicit. The calendar reuses the authoritative feed derivation, so the
    # feed/stats/daily views cannot drift.
    app.include_router(lineage_feed.router, prefix=API_PREFIX)
    app.include_router(lineage_stats.router, prefix=API_PREFIX)
    app.include_router(lineage_calendar.router, prefix=API_PREFIX)
    # "/lineage/overview" is a literal domain dashboard snapshot; register it
    # beside the other lineage literals so "overview" stays unambiguous against
    # the "/lineage" feed, "/lineage/stats" and nested single-relationship routes.
    app.include_router(lineage_domain_overview.router, prefix=API_PREFIX)
    # "/lineage/{relationship_id}/overview" is a nested single-relationship view;
    # mount it beside the other lineage routers so its literal suffix stays explicit.
    app.include_router(lineage_overview.router, prefix=API_PREFIX)
    # "/versions/feed", "/versions/stats" and "/versions/calendar" are literal
    # paths with no templated sibling; register them directly to keep all three
    # version paths explicit. The calendar reuses the authoritative feed
    # derivation, so the feed/stats/daily views cannot drift.
    app.include_router(version_feed.router, prefix=API_PREFIX)
    app.include_router(version_stats.router, prefix=API_PREFIX)
    app.include_router(version_calendar.router, prefix=API_PREFIX)
    # "/versions/overview" is a literal path with no single-segment templated
    # sibling; mount it beside the other version routers. It reuses the exact
    # /versions/stats + /versions/feed derivations so the snapshot cannot drift.
    app.include_router(version_domain_overview.router, prefix=API_PREFIX)

    # Backwards-compatible unprefixed probe from the original scaffold.
    @app.get("/health", response_model=HealthResponse, include_in_schema=False)
    def legacy_health() -> HealthResponse:
        return HealthResponse(
            status="ok" if store.ping() else "down",
            version=APP_VERSION,
        )

    return app


app = create_app()


__all__ = ["app", "create_app"]
