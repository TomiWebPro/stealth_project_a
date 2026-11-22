/**
 * Authoritative project-domain overview derivation + query helpers (C483
 * follow-up).
 *
 * The backend (`ProjectDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `ProjectStatsRepository.stats` supplies the whole-scope portfolio totals, the
 * zero-filled lifecycle breakdown and the newest-project recency signal, while
 * `ProjectFeedRepository.feed` supplies the bounded newest-first recent projects.
 * Both read the same `PROJECTS` collection the `/projects` routers write.
 *
 * `lib/projectDomainOverview` reproduces that derivation by reusing
 * `deriveProjectStats`/`deriveProjectFeed` over the same project/asset/
 * conversation/job/organization seeds, so the stats, feed, calendar and overview
 * views cannot disagree in mock mode either and the parity guard can drive both
 * transports over identical data. Only `recent_projects` is bounded by
 * `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope. An unknown-but-valid `org_id` yields a zero-filled snapshot
 * (matching `/projects?org_id=`) — it is not an error. Router-style 422
 * validation is mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveProjectFeed } from "./projectFeed";
import { deriveProjectStats } from "./projectStats";
import type {
  Asset,
  Conversation,
  Job,
  Organization,
  Project,
  ProjectDomainOverview,
} from "./types";

/** Optional scope/page bound mirrored from the authoritative `/projects/overview` endpoint. */
export interface ProjectDomainOverviewOptions {
  readonly orgId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_PROJECT_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) org is not an error — both derivations
 * simply yield a zero-filled snapshot, matching the backend.
 */
export function validateProjectDomainOverviewArgs(options: ProjectDomainOverviewOptions = {}): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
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
      message: "Project overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the project portfolio dashboard snapshot exactly as the backend
 * repository does: whole-scope counts, zero-filled lifecycle breakdown and
 * newest-project recency come from the stats projection, while only the newest-
 * first `recent_projects` page comes from the feed projection. An empty scope
 * (including an unknown-but-valid org) yields zero counts, a zero-filled
 * lifecycle breakdown, an empty recent list and a `null` recency signal (never
 * an error).
 */
export function deriveProjectDomainOverview(
  projects: readonly Project[],
  assets: readonly Asset[],
  conversations: readonly Conversation[],
  jobs: readonly Job[],
  organizations: readonly Organization[],
  now: string,
  options: ProjectDomainOverviewOptions = {},
): ProjectDomainOverview {
  const { recentLimit = DEFAULT_PROJECT_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveProjectStats(projects, assets, conversations, jobs, now, {
    orgId: options.orgId,
  });
  const feed = deriveProjectFeed(projects, organizations, now, {
    orgId: options.orgId,
    limit: recentLimit,
  });

  return {
    counts: {
      total: stats.total,
      active: stats.active,
      archived: stats.archived,
      total_assets: stats.total_assets,
      total_conversations: stats.total_conversations,
      total_jobs: stats.total_jobs,
      average_assets_per_project: stats.average_assets_per_project,
      average_jobs_per_project: stats.average_jobs_per_project,
    },
    by_lifecycle: stats.by_lifecycle,
    recent_projects: feed.items ?? [],
    newest_project_at: stats.newest_project_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/projects/overview` request. */
export function projectDomainOverviewQueryParams(
  options: ProjectDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, recent_limit: options.recentLimit };
}
