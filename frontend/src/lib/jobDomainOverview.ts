/**
 * Authoritative job-domain overview derivation + query helpers (C479
 * follow-up).
 *
 * The backend (`JobDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `JobStatsRepository.stats` supplies the whole-scope job totals, the zero-filled
 * status/per-operation breakdowns and the success/in-flight/completed/timing
 * signals, while `JobFeedRepository.feed` supplies the bounded newest-first
 * recent jobs. Both read the same `JOBS` collection the `/jobs` routers write.
 *
 * `lib/jobDomainOverview` reproduces that derivation by reusing
 * `deriveJobStats`/`deriveJobFeed` over the same job/project seeds, so the
 * stats, feed, calendar and overview views cannot disagree in mock mode either
 * and the parity guard can drive both transports over identical data. Only
 * `recent_jobs` is bounded by `recent_limit`; counts, breakdowns and signals
 * always describe the whole filtered scope. Router-style 422 validation and an
 * unknown-project 404 (raised by the feed derivation) are mirrored by the fetch
 * layer.
 */

import { ApiError } from "../api/client";
import { deriveJobFeed } from "./jobFeed";
import { deriveJobStats } from "./jobStats";
import type { Job, JobDomainOverview, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/jobs/overview` endpoint. */
export interface JobDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_JOB_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is checked against the project
 * seeds by the mock fetch, matching `projects.get_or_raise` on the backend.
 */
export function validateJobDomainOverviewArgs(options: JobDomainOverviewOptions = {}): void {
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
      message: "Job overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the job execution dashboard snapshot exactly as the backend repository
 * does: whole-scope counts, zero-filled status/per-operation breakdowns and
 * success/timing signals come from the stats projection, while only the newest-
 * first `recent_jobs` page comes from the feed projection. An empty scope yields
 * zero counts, zero-filled breakdowns, an empty recent list and a `null` average
 * duration (never an error).
 */
export function deriveJobDomainOverview(
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: JobDomainOverviewOptions = {},
): JobDomainOverview {
  const { recentLimit = DEFAULT_JOB_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveJobStats(jobs, now, { projectId: options.projectId });
  const feed = deriveJobFeed(jobs, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total: stats.total,
      in_flight: stats.in_flight,
      completed: stats.completed,
      success_rate: stats.success_rate,
      average_duration_seconds: stats.average_duration_seconds,
    },
    by_status: stats.by_status,
    by_operation: stats.by_operation,
    recent_jobs: feed.items ?? [],
    generated_at: now,
  };
}

/** Query-string values for the live `/jobs/overview` request. */
export function jobDomainOverviewQueryParams(
  options: JobDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
