/**
 * Authoritative timeline-domain overview derivation + query helpers (C570
 * follow-up).
 *
 * The backend (`TimelineDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `TimelineStatsRepository.stats` supplies the whole-scope entry/project totals,
 * the zero-filled kind and per-project breakdowns and the newest-entry recency,
 * while `TimelineRepository.timeline` supplies the bounded newest-first
 * `recent_entries` page. Both derive the same cross-domain stream from the
 * authoritative stores, so removing this router leaves no collection behind.
 *
 * `lib/timelineDomainOverview` reproduces that derivation by reusing
 * `deriveTimelineStats`/`deriveTimeline` over the same seeds, so the feed, the
 * stats and the overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_entries` is bounded by `recent_limit` and narrowed by `kind`; counts,
 * breakdowns and recency always describe the whole `project_id`-filtered scope.
 * Router-style 422 validation and the unknown-project 404 are mirrored here.
 */

import { ApiError } from "../api/client";
import { deriveTimeline, type TimelineSeeds } from "./timeline";
import { deriveTimelineStats } from "./timelineStats";
import type { TimelineDomainOverview, TimelineKind } from "./types";

/** Optional scopes/filter and page bound mirrored from `/timeline/overview`. */
export interface TimelineDomainOverviewOptions {
  readonly projectId?: string;
  readonly kind?: TimelineKind;
  readonly recentLimit?: number;
}

export const DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

/** Canonical domain kinds in the backend's `get_args(TimelineKind)` order. */
const VALID_KINDS: readonly TimelineKind[] = [
  "project",
  "asset",
  "job",
  "conversation",
  "message",
  "comment",
  "upload",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `project_id`, an unknown `kind`
 * or a `recent_limit` outside 1..50 is rejected with a 422. An unknown (but
 * well-formed) project is checked against the project seeds by the mock fetch
 * and raises a normalized 404, matching the backend's feed-derived guard.
 */
export function validateTimelineDomainOverviewArgs(
  options: TimelineDomainOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !VALID_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid timeline kind.",
      details: [
        {
          field: "kind",
          message: "kind must be one of project, asset, job, conversation, message, comment, upload",
        },
      ],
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
      message: "Timeline overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the timeline-domain dashboard snapshot exactly as the backend
 * repository does: the stats-shared whole-scope totals, zero-filled breakdowns
 * and recency are never bounded by `recent_limit` and ignore `kind`, while only
 * the newest-first `recent_entries` page is limited by `recent_limit` and
 * narrowed by `kind`. Both projections apply the `project_id` scope so the
 * snapshot always agrees with the filtered `/timeline/stats` and `/timeline`
 * views. An empty scope yields zero counts, empty breakdowns, an empty recent
 * page and a `null` recency (never an error).
 */
export function deriveTimelineDomainOverview(
  seeds: TimelineSeeds,
  options: TimelineDomainOverviewOptions = {},
): TimelineDomainOverview {
  const { recentLimit = DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveTimelineStats(seeds, { projectId: options.projectId });
  const feed = deriveTimeline(seeds, {
    projectId: options.projectId,
    kind: options.kind,
    limit: recentLimit,
  });

  return {
    counts: {
      total_entries: stats.total_entries,
      total_projects: stats.total_projects,
    },
    by_kind: stats.by_kind,
    by_project: stats.by_project,
    recent_entries: feed.items,
    newest_entry_at: stats.newest_entry_at,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/timeline/overview` request. */
export function timelineDomainOverviewQueryParams(
  options: TimelineDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    kind: options.kind,
    recent_limit: options.recentLimit,
  };
}
