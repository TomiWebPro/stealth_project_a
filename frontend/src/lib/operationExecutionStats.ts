/**
 * Authoritative per-operation execution statistics derivation + query helpers
 * (C345 follow-up).
 *
 * The backend (`OperationExecutionStatsRepository`) derives the whole snapshot
 * from the authoritative job store on every call — the same store `JobRepository`
 * writes and `JobStatsRepository` aggregates — so there is no second index.
 * `lib/operationExecutionStats` reproduces that derivation exactly so mock mode
 * stays at feature parity with live mode and the parity guard can drive both
 * transports over the same seeds. `by_status`, the success rate and the mean
 * duration reuse the canonical job-stats rules so the two views cannot drift.
 */

import { ApiError } from "../api/client";
import type { Job, OperationExecutionStats } from "./types";
import { JOB_STATUSES } from "./jobStats";

/** Optional scope mirrored from the authoritative `/operations/{id}/stats` endpoint. */
export interface OperationExecutionStatsOptions {
  readonly projectId?: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's `project_id` validation (an optional UUID) so mock and
 * live fail identically with the shared normalized error envelope.
 */
export function validateOperationExecutionStatsArgs(
  options: OperationExecutionStatsOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/** Python-compatible 3-decimal rounding for the derived ratio/mean. */
function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/** Wall-clock seconds for a job with both timing endpoints, else `null`. */
function durationSeconds(job: Job): number | null {
  if (!job.started_at || !job.finished_at) return null;
  const start = Date.parse(job.started_at);
  const finish = Date.parse(job.finished_at);
  if (Number.isNaN(start) || Number.isNaN(finish)) return null;
  return Math.max(0, (finish - start) / 1000);
}

/**
 * Derive execution metrics for one catalog operation exactly as the backend
 * repository does: filter the job store by operation id (and an optional
 * project scope), zero-fill the canonical status buckets, compute terminal-only
 * success rate, in-flight/completed counts, a mean duration over jobs carrying
 * both timing endpoints and the newest job creation time. An empty scope yields
 * zero counts, a fully zero-filled breakdown and `null` derived signals — never
 * an error.
 */
export function deriveOperationExecutionStats(
  operationId: string,
  jobs: readonly Job[],
  now: string,
  options: OperationExecutionStatsOptions = {},
): OperationExecutionStats {
  const scoped = jobs.filter(
    (job) =>
      job.operation_id === operationId &&
      (options.projectId === undefined || job.project_id === options.projectId),
  );

  const statusCounts: Record<string, number> = {};
  for (const status of JOB_STATUSES) statusCounts[status] = 0;
  for (const job of scoped) statusCounts[job.status] = (statusCounts[job.status] ?? 0) + 1;
  const byStatus = JOB_STATUSES.map((status) => ({
    status,
    count: statusCounts[status] ?? 0,
  }));

  const succeeded = statusCounts["succeeded"] ?? 0;
  const failed = statusCounts["failed"] ?? 0;
  const canceled = statusCounts["canceled"] ?? 0;
  const terminal = succeeded + failed;
  const successRate = terminal ? round3(succeeded / terminal) : 0.0;
  const inFlight = (statusCounts["queued"] ?? 0) + (statusCounts["running"] ?? 0);
  const completed = terminal + canceled;

  const durations: number[] = [];
  for (const job of scoped) {
    const duration = durationSeconds(job);
    if (duration !== null) durations.push(duration);
  }
  const averageDuration = durations.length
    ? round3(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : null;

  const newestJobAt = scoped.reduce<string | null>(
    (newest, job) => (newest === null || job.created_at > newest ? job.created_at : newest),
    null,
  );

  return {
    operation_id: operationId,
    total: scoped.length,
    by_status: byStatus,
    succeeded,
    failed,
    canceled,
    success_rate: successRate,
    in_flight: inFlight,
    completed,
    average_duration_seconds: averageDuration,
    newest_job_at: newestJobAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/operations/{id}/stats` request. */
export function operationExecutionStatsQueryParams(
  options: OperationExecutionStatsOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId };
}
