/**
 * Authoritative job calendar derivation + query helpers (C386 follow-up).
 *
 * The backend (`JobCalendarRepository`) keeps no second index: it reuses the very
 * same job projection as `/jobs/feed` with an effectively unlimited limit, then
 * buckets each job by its own UTC calendar day. `lib/jobCalendar` reproduces that
 * derivation by building the feed through `lib/jobFeed`, so the feed, the stats
 * snapshot and this daily view can never drift in mock mode either and the parity
 * guard can drive both transports over the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveJobFeed, VALID_JOB_STATUSES } from "./jobFeed";
import type { JobFeedOptions } from "./jobFeed";
import { JOB_STATUSES } from "./jobStats";
import type {
  Job,
  JobCalendar,
  JobCalendarDay,
  JobFeedItem,
  JobStatus,
  JobStatusCount,
  Project,
} from "./types";

/** Optional filters mirrored from the authoritative `/jobs/calendar` endpoint. */
export interface JobCalendarOptions {
  readonly projectId?: string;
  readonly status?: JobStatus;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived job (mirrors backend `_ALL_JOBS`).
const ALL_JOBS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id`, canonical `status` and bounded
 * `limit` validation so mock and live fail identically with the shared normalized
 * error envelope. An unknown (but well-formed) project is checked against the
 * project seeds by the mock fetch, matching the backend's feed guard.
 */
export function validateJobCalendarArgs(options: JobCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.status !== undefined && !VALID_JOB_STATUSES.includes(options.status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid job status.",
      details: [
        {
          field: "status",
          message: "status must be one of queued, running, succeeded, failed, canceled",
        },
      ],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Job calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily job calendar exactly as the backend repository does: build
 * the newest-first job feed over the authoritative stores (unlimited so the
 * breakdowns cover every job), zero-fill `by_status` over the canonical job
 * lifecycle order for the whole scope, group jobs by their own UTC calendar day
 * with a zero-filled per-status breakdown per day, emit only active days ordered
 * newest-first by ISO date, and take the newest job by `(created_at, job_id)`.
 * `total` counts distinct active days and `total_jobs` the jobs, both before the
 * `limit` page; counts/recency are never bounded by the page.
 */
export function deriveJobCalendar(
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: JobCalendarOptions = {},
): JobCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: JobFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.status ? { status: options.status } : {}),
    limit: ALL_JOBS,
  };
  const feed = deriveJobFeed(jobs, projects, now, feedOptions);
  const items: JobFeedItem[] = feed.items ?? [];

  const statusCounts = new Map<string, number>();
  for (const item of items) {
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
  }
  const byStatus: JobStatusCount[] = JOB_STATUSES.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayStatuses = grouped.get(day);
    if (dayStatuses === undefined) {
      dayStatuses = new Map<string, number>();
      grouped.set(day, dayStatuses);
    }
    dayStatuses.set(item.status, (dayStatuses.get(item.status) ?? 0) + 1);
  }

  const days: JobCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayStatuses]) => ({
      date,
      count: [...dayStatuses.values()].reduce((sum, n) => sum + n, 0),
      by_status: JOB_STATUSES.map((status) => ({ status, count: dayStatuses.get(status) ?? 0 })),
    }));

  let newest: JobFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.job_id > newest.job_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_jobs: feed.total,
    by_status: byStatus,
    newest_job_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/jobs/calendar` request. */
export function jobCalendarQueryParams(
  options: JobCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    status: options.status,
    limit: options.limit,
  };
}
