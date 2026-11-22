/**
 * Authoritative job retry calendar derivation + query helpers (C426 follow-up).
 *
 * The backend (`RetryCalendarRepository`) keeps no second index: it reuses the
 * very same retried-job projection as `GET /retries/feed` (with an effectively
 * unlimited limit), then buckets each retried job by the UTC calendar day of its
 * `retried_at` recency signal. The feed already joins the timestamp-free retry
 * ledger to jobs/projects for identity, per-job retry counts and the latest
 * created/started/finished activity signal (skipping orphans) and applies the
 * optional project scope, so the calendar inherits identical filtering and 404
 * behaviour. `lib/retryCalendar` reproduces that derivation by building the feed
 * through `lib/retryFeed`, so the feed, the retry stats and this daily view can
 * never drift in mock mode either and the parity guard can drive both transports
 * over the very same seeds.
 *
 * Only days that actually contain retried jobs are emitted, ordered newest-first
 * by ISO date. Each day carries a zero-filled `RetryStatusCount` breakdown over
 * the canonical `JobStatus` order. `total` (active days), `total_jobs`,
 * `total_retries` and `by_status` describe the whole filtered scope before the
 * `limit` page; counts and recency are never bounded by the page.
 */

import { ApiError } from "../api/client";
import { deriveRetryFeed } from "./retryFeed";
import type { RetryFeedOptions } from "./retryFeed";
import { JOB_STATUSES } from "./retryStats";
import type {
  Job,
  JobStatus,
  Project,
  RetryCalendar,
  RetryCalendarDay,
  RetryStatusCount,
} from "./types";

/** Optional scope + page bounds mirrored from the authoritative `/retries/calendar` endpoint. */
export interface RetryCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived retried job
// (mirrors backend `_ALL_RETRIES`).
const ALL_RETRIES = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is a 404 checked by the fetch layer
 * against the project seeds, matching the backend feed guard.
 */
export function validateRetryCalendarArgs(options: RetryCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Retry calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily retry calendar exactly as the backend repository does: build
 * the newest-first retry feed over the authoritative ledger (unlimited so the
 * breakdowns cover every retried job), optionally scope it by project, zero-fill
 * `by_status` over the canonical `JobStatus` order for the whole scope, group
 * retried jobs by their own UTC `retried_at` day with a zero-filled per-day
 * status breakdown, emit only active days ordered newest-first by ISO date and
 * take the newest job by `(retried_at, job_id)`. `total` counts distinct active
 * days, `total_jobs` the distinct retried jobs and `total_retries` the accepted
 * retries in scope, all before the `limit` page.
 */
export function deriveRetryCalendar(
  retries: readonly { readonly job_id: string }[],
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: RetryCalendarOptions = {},
): RetryCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: RetryFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_RETRIES,
  };
  const feed = deriveRetryFeed(retries, jobs, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallStatuses = new Map<JobStatus, number>();
  for (const status of JOB_STATUSES) overallStatuses.set(status, 0);
  for (const item of items) {
    overallStatuses.set(item.status, (overallStatuses.get(item.status) ?? 0) + 1);
  }
  const byStatus: RetryStatusCount[] = JOB_STATUSES.map((status) => ({
    status,
    jobs: overallStatuses.get(status) ?? 0,
  }));

  // Group retried jobs by the UTC day of their recency signal (ISO dates sort
  // chronologically).
  const grouped = new Map<string, JobStatus[]>();
  for (const item of items) {
    // `retried_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.retried_at.slice(0, 10);
    const statuses = grouped.get(day);
    if (statuses === undefined) grouped.set(day, [item.status]);
    else statuses.push(item.status);
  }

  const days: RetryCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, statuses]) => {
      const dayStatuses = new Map<JobStatus, number>();
      for (const status of JOB_STATUSES) dayStatuses.set(status, 0);
      for (const status of statuses) dayStatuses.set(status, (dayStatuses.get(status) ?? 0) + 1);
      return {
        date,
        count: statuses.length,
        by_status: JOB_STATUSES.map((status) => ({ status, jobs: dayStatuses.get(status) ?? 0 })),
      };
    });

  // The feed orders items newest-first by (retried_at, job_id), so the first item
  // is already the deterministic newest-retry recency signal.
  const newestAt = items[0]?.retried_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_jobs: feed.total,
    total_retries: items.reduce((sum, item) => sum + item.retries, 0),
    by_status: byStatus,
    newest_retry_at: newestAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/retries/calendar` request. */
export function retryCalendarQueryParams(
  options: RetryCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
