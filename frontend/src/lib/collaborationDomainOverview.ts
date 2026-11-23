/**
 * Authoritative collaboration-domain overview derivation + query helpers (C529
 * follow-up).
 *
 * The backend (`CollaborationDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `CollaborationStatsRepository.stats` supplies the whole-scope
 * presence/comment/participant totals, the zero-filled presence-state and
 * per-project breakdowns and the whole-scope newest-presence/newest-comment
 * recency, while `CollaborationFeedRepository.feed` supplies the bounded
 * newest-first page of collaboration signals. Both derive from the same
 * authoritative `PRESENCE`/`COMMENTS` stores, so removing this router leaves no
 * collection behind.
 *
 * `lib/collaborationDomainOverview` reproduces that derivation by reusing
 * `deriveCollaborationStats`/`deriveCollaborationFeed` over the same seeds, so the
 * stats, feed and overview views cannot disagree in mock mode either and the parity
 * guard can drive both transports over identical data. Only `recent_signals` is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. Router-style 422 validation is mirrored here (project id
 * via the stats validator, `recent_limit` bounds via the router's 1..50 range).
 */

import { ApiError } from "../api/client";
import { deriveCollaborationFeed, type CollaborationFeedOptions } from "./collaborationFeed";
import {
  deriveCollaborationStats,
  type CollaborationStatsOptions,
  validateCollaborationStatsArgs,
} from "./collaborationStats";
import type { CollaborationDomainOverview, Comment, Presence, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/collaboration/overview` endpoint. */
export interface CollaborationDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

/** How many recent signals the page includes by default (matches the router). */
export const DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Upper bound on `recent_limit` from the router's `Query(ge=1, le=50)`. */
const MAX_RECENT_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Project-id validation is shared with
 * `/collaboration/stats` so the two views cannot drift; `recent_limit` uses the
 * overview router's tighter 1..50 range. An unknown-but-valid project is a 404
 * checked by the fetch layer against the project seeds.
 */
export function validateCollaborationDomainOverviewArgs(
  options: CollaborationDomainOverviewOptions = {},
): void {
  const statsOptions: CollaborationStatsOptions = { projectId: options.projectId };
  validateCollaborationStatsArgs(statsOptions);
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
 * Derive the collaboration-domain dashboard snapshot exactly as the backend
 * repository does: whole-scope totals, breakdowns and recency come from the stats
 * projection, while only `recent_signals` comes from the feed projection (bounded
 * by `recentLimit`, defaulting to 5). Both are scoped to the same project; an empty
 * scope yields zero counts, zero-filled breakdowns and an empty recent page (never
 * an error).
 */
export function deriveCollaborationDomainOverview(
  presences: readonly Presence[],
  comments: readonly Comment[],
  projects: readonly Project[],
  now: string,
  options: CollaborationDomainOverviewOptions = {},
): CollaborationDomainOverview {
  const stats = deriveCollaborationStats(presences, comments, now, {
    projectId: options.projectId,
  });
  const feedOptions: CollaborationFeedOptions = {
    projectId: options.projectId,
    limit: options.recentLimit ?? DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  };
  const feed = deriveCollaborationFeed(presences, comments, projects, now, feedOptions);

  return {
    counts: {
      total_presence: stats.total_presence,
      total_comments: stats.total_comments,
      total_participants: stats.total_participants,
    },
    by_state: stats.by_state,
    by_project: stats.by_project,
    // Whole-scope breakdowns above are never bounded by the recent page.
    recent_signals: feed.items,
    newest_presence_at: stats.newest_presence_at,
    newest_comment_at: stats.newest_comment_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/collaboration/overview` request. */
export function collaborationDomainOverviewQueryParams(
  options: CollaborationDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
