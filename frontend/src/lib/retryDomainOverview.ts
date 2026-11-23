/**
 * Authoritative retry-domain overview derivation + query helpers (C552
 * follow-up).
 *
 * The backend (`RetryDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `RetryStatsRepository.stats` supplies the whole-scope retry/job totals, the
 * zero-filled retried-jobs-by-status breakdown, the per-project retry/job activity
 * and the newest-retry recency signal, while `RetryFeedRepository.feed` supplies
 * the bounded newest-first `recent_retries` page (with joined project names). Both
 * read the same authoritative `JOB_RETRIES` ledger joined to jobs/projects, so
 * removing this router leaves no collection behind.
 *
 * `lib/retryDomainOverview` reproduces that derivation by reusing
 * `deriveRetryStats`/`deriveRetryFeed` over the same ledger/job/project seeds, so
 * the stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_retries` is bounded by `recent_limit`; counts, breakdowns and recency
 * always describe the whole filtered scope. An unknown `project_id` is a
 * normalized 404 (checked by the fetch layer). Router-style 422 validation is
 * mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveRetryFeed } from "./retryFeed";
import type { JobRetryRecord } from "./retryStats";
import { deriveRetryStats } from "./retryStats";
import type { Job, Project, RetryDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/retries/overview` endpoint. */
export interface RetryDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_RETRY_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateRetryDomainOverviewArgs(
  options: RetryDomainOverviewOptions = {},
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
      message: "Retry overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the retry-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the zero-filled by-status/per-project breakdowns and
 * recency come from the stats projection, while only the newest-first
 * `recent_retries` page comes from the feed projection. An empty scope yields
 * zero counts, empty breakdowns, an empty recent list and a `null` recency signal
 * (never an error).
 */
export function deriveRetryDomainOverview(
  retries: readonly JobRetryRecord[],
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: RetryDomainOverviewOptions = {},
): RetryDomainOverview {
  const { recentLimit = DEFAULT_RETRY_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveRetryStats(retries, jobs, now, { projectId: options.projectId });
  const feed = deriveRetryFeed(retries, jobs, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_retries: stats.total_retries,
      total_jobs: stats.total_jobs,
    },
    by_status: stats.by_status,
    by_project: stats.by_project,
    recent_retries: feed.items,
    newest_retry_at: stats.newest_retry_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/retries/overview` request. */
export function retryDomainOverviewQueryParams(
  options: RetryDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
