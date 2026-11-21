/**
 * Authoritative per-operation job feed derivation + query helpers (C349 follow-up).
 *
 * The backend (`OperationJobFeedRepository`) keeps no second index: it derives a
 * bounded, newest-first job feed fresh from the authoritative `JOBS` collection
 * — the same store `JobRepository` writes, `JobStatsRepository` aggregates and
 * `JobFeedRepository` projects — filtered to one catalog operation. Each item
 * reuses the canonical `JobFeedItem` projection from `GET /jobs/feed` with its
 * project display name joined from the authoritative project store, so this
 * drill-down view can never disagree with `/jobs/feed` or `/operations/{id}/stats`.
 * Ordering is descending `(created_at, job_id)` for a deterministic cross-backend
 * sequence and `total` counts the whole operation scope before the `limit` page.
 *
 * `lib/operationJobFeed` reproduces that derivation over the same seeds so mock
 * mode stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data. Validation and projection deliberately delegate
 * to `lib/jobFeed` so the two views cannot drift on filters, enums or bounds.
 */

import type { Job, OperationJobFeed, Project } from "./types";
import { deriveJobFeed, validateJobFeedArgs } from "./jobFeed";

/** Optional scope/filter/page mirrored from the authoritative `/operations/{id}/jobs` endpoint. */
export interface OperationJobFeedOptions {
  readonly projectId?: string;
  readonly status?: Job["status"];
  readonly limit?: number;
}

/**
 * Mirror the router's query validation. The fields are identical to
 * `/jobs/feed`, so delegating to its validator guarantees the same 422 envelope
 * for a malformed project id, an invalid status or a `limit` outside 1..200.
 */
export function validateOperationJobFeedArgs(options: OperationJobFeedOptions = {}): void {
  validateJobFeedArgs(options);
}

/**
 * Derive the feed exactly as the backend repository does: filter the job store
 * to one operation first, then reuse the canonical `/jobs/feed` projection for
 * the project-name join, optional project/status scopes, newest-first ordering
 * and the bounded `limit` page. `total` counts every matching job before paging;
 * an empty scope yields an empty feed (never an error).
 */
export function deriveOperationJobFeed(
  operationId: string,
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: OperationJobFeedOptions = {},
): OperationJobFeed {
  const scoped = jobs.filter((job) => job.operation_id === operationId);
  const feed = deriveJobFeed(scoped, projects, now, options);
  return {
    operation_id: operationId,
    items: feed.items,
    total: feed.total,
    generated_at: now,
  };
}

/** Query-string values for the live `/operations/{id}/jobs` request. */
export function operationJobFeedQueryParams(
  options: OperationJobFeedOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    status: options.status,
    limit: options.limit,
  };
}
