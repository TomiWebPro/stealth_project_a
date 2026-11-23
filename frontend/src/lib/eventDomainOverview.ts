/**
 * Authoritative event-domain overview derivation + query helpers (C534 follow-up).
 *
 * The backend (`EventDomainOverviewRepository`) keeps no second index: it combines
 * two existing authoritative projections so the snapshot cannot drift —
 * `EventStatsRepository.stats` supplies the whole-scope event/job totals, the
 * zero-filled event-type breakdown, the per-job activity breakdown and the
 * whole-scope newest-event recency, while `EventFeedRepository.feed` supplies the
 * bounded newest-first page of job events. Both derive from the same authoritative
 * `JOB_EVENTS` collection the SSE/polling endpoints read, so removing this router
 * leaves no collection behind.
 *
 * `lib/eventDomainOverview` reproduces that derivation by reusing
 * `deriveEventStats`/`deriveEventFeed` over the same seeds, so the stats, feed and
 * overview views cannot disagree in mock mode either and the parity guard can
 * drive both transports over identical data. Only `recent_events` is bounded by
 * `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope. Router-style 422 validation is mirrored here (project id via
 * the stats validator, `recent_limit` bounds via the router's 1..50 range).
 */

import { ApiError } from "../api/client";
import { deriveEventFeed, type EventFeedOptions } from "./eventFeed";
import {
  deriveEventStats,
  type EventStatsOptions,
  validateEventStatsArgs,
} from "./eventStats";
import type { EventDomainOverview, Job, JobEvent, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/events/overview` endpoint. */
export interface EventDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

/** How many recent events the page includes by default (matches the router). */
export const DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Upper bound on `recent_limit` from the router's `Query(ge=1, le=50)`. */
const MAX_RECENT_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Project-id validation is shared with
 * `/events/stats` so the two views cannot drift; `recent_limit` uses the overview
 * router's tighter 1..50 range. An unknown-but-valid project is a 404 checked by
 * the fetch layer against the project seeds.
 */
export function validateEventDomainOverviewArgs(
  options: EventDomainOverviewOptions = {},
): void {
  const statsOptions: EventStatsOptions = { projectId: options.projectId };
  validateEventStatsArgs(statsOptions);
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the event-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, breakdowns and recency come from the stats projection,
 * while only `recent_events` comes from the feed projection (bounded by
 * `recentLimit`, defaulting to 5). Both are scoped to the same project; an empty
 * scope yields zero counts, zero-filled breakdowns and an empty recent page (never
 * an error).
 */
export function deriveEventDomainOverview(
  events: readonly JobEvent[],
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: EventDomainOverviewOptions = {},
): EventDomainOverview {
  const stats = deriveEventStats(events, jobs, now, {
    projectId: options.projectId,
  });
  const feedOptions: EventFeedOptions = {
    projectId: options.projectId,
    limit: options.recentLimit ?? DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT,
  };
  const feed = deriveEventFeed(events, jobs, projects, now, feedOptions);

  return {
    counts: {
      total_events: stats.total_events,
      total_jobs: stats.total_jobs,
    },
    by_type: stats.by_type,
    by_job: stats.by_job,
    // Whole-scope breakdowns above are never bounded by the recent page.
    recent_events: feed.items,
    newest_event_at: stats.newest_event_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/events/overview` request. */
export function eventDomainOverviewQueryParams(
  options: EventDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
