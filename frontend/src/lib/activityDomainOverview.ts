/**
 * Authoritative activity-domain overview derivation + query helpers (C513
 * follow-up).
 *
 * The backend (`ActivityDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `ActivityStatsRepository.stats` supplies the whole-scope event/participant
 * totals, the zero-filled per-kind breakdown, the per-project activity breakdown
 * and the whole-scope newest-event recency, while `ActivityRepository.feed`
 * supplies the bounded newest-first recent events. Both derive from the same
 * authoritative asset/job/comment stores, so removing this router leaves no
 * collection behind.
 *
 * `lib/activityDomainOverview` reproduces that derivation by reusing
 * `deriveActivityStats`/`deriveActivityFeed` over the same seeds, so the stats,
 * feed and overview views cannot disagree in mock mode either and the parity
 * guard can drive both transports over identical data. Only `recent_events` is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. Router-style 422 validation is mirrored here; an unknown
 * `project_id` is a normalized 404 raised by the fetching layer (as on the
 * backend, where the stats/feed derivations call `projects.get_or_raise`).
 */

import { ApiError } from "../api/client";
import { deriveActivityFeed } from "./activity";
import { deriveActivityStats } from "./activityStats";
import type { ActivityDomainOverview, Asset, Comment, Job } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/activity/overview` endpoint. */
export interface ActivityDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 raised by the fetch
 * layer, not here.
 */
export function validateActivityDomainOverviewArgs(
  options: ActivityDomainOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Activity overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the activity-domain dashboard snapshot exactly as the backend
 * repository does: whole-scope totals, the zero-filled per-kind and per-project
 * breakdowns and the whole-scope newest-event recency come from the stats
 * projection, while only the newest-first `recent_events` page comes from the
 * feed projection (bounded by `recent_limit`). An empty scope yields zero counts,
 * empty breakdowns, an empty recent page and `newest_event_at: null` (never an
 * error).
 */
export function deriveActivityDomainOverview(
  assets: readonly Asset[],
  jobs: readonly Job[],
  comments: readonly Comment[],
  now: string,
  options: ActivityDomainOverviewOptions = {},
): ActivityDomainOverview {
  const scope = options.projectId ? { projectId: options.projectId } : {};
  const stats = deriveActivityStats(assets, jobs, comments, now, scope);
  const feed = deriveActivityFeed(assets, jobs, comments, {
    ...scope,
    limit: options.recentLimit ?? DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  });

  return {
    counts: {
      total_events: stats.total_events,
      total_participants: stats.total_participants,
    },
    by_kind: stats.by_kind,
    by_project: stats.by_project,
    recent_events: feed.events,
    // Whole-scope recency, never bounded by the recent_events page.
    newest_event_at: stats.newest_event_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/activity/overview` request. */
export function activityDomainOverviewQueryParams(
  options: ActivityDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
