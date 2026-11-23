/**
 * Authoritative workspace job-board derivation + query helpers (C588
 * follow-up).
 *
 * The backend (`WorkspaceJobsRepository`) keeps no second index: it pages over
 * the authoritative job store and composes every row from the canonical
 * `JobOverviewRepository.overview` derivation, so the board cannot drift from
 * the single-job endpoint. `total` and the zero-filled `by_status` breakdown
 * describe the whole filtered scope and are never bounded by `limit`; only
 * `jobs` is a bounded newest-first page with a deterministic `(created_at, id)`
 * tie-break.
 *
 * `lib/workspaceJobs` reproduces that composition from the shared mock seeds —
 * reusing the same single-job overview helper and the canonical `JobStatus`
 * literal as `/jobs/stats` — so mock mode stays at parity with the live
 * `/workspace/jobs` endpoint and the parity guard can drive both transports
 * over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveJobOverview } from "./jobOverview";
import type { JobOverviewSeeds } from "./jobOverview";
import { JOB_STATUSES } from "./jobStats";
import type { JobStatus, JobStatusCount, WorkspaceJobBoard } from "./types";

/** Optional filters mirrored from the authoritative `/workspace/jobs` endpoint. */
export interface WorkspaceJobBoardOptions {
  readonly status?: JobStatus;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceJobBoardSeeds extends JobOverviewSeeds {}

export const DEFAULT_WORKSPACE_JOB_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's literal `status` filter, optional-UUID `project_id` and
 * `limit` bounds (ge=1, le=100) so mock and live fail identically with the
 * shared normalized 422 envelope. An unknown project id is a 404 checked by the
 * fetch layer.
 */
export function validateWorkspaceJobBoardArgs(options: WorkspaceJobBoardOptions = {}): void {
  const { status, projectId, limit } = options;
  if (status !== undefined && !JOB_STATUSES.includes(status)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid job status.",
      details: [{ field: "status", message: "status must be a valid job status" }],
    });
  }
  if (projectId !== undefined && !UUID_PATTERN.test(projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    limit !== undefined &&
    (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Job board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: apply the optional
 * project/status scopes, reverse sort by `(created_at, id)`, count the whole
 * filtered scope before the page, then compose bounded rows from the canonical
 * single-job overview derivation (without its recent-event page). Empty stores
 * yield a zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceJobBoard(
  seeds: WorkspaceJobBoardSeeds,
  options: WorkspaceJobBoardOptions = {},
): WorkspaceJobBoard {
  const { status, projectId, limit = DEFAULT_WORKSPACE_JOB_BOARD_LIMIT } = options;
  const filtered = seeds.jobs
    .filter(
      (job) =>
        (projectId === undefined || job.project_id === projectId) &&
        (status === undefined || job.status === status),
    )
    .sort(
      (a, b) =>
        b.created_at.localeCompare(a.created_at) || String(b.id).localeCompare(String(a.id)),
    );

  const statusCounts = new Map<string, number>();
  for (const job of filtered) {
    statusCounts.set(job.status, (statusCounts.get(job.status) ?? 0) + 1);
  }

  const jobs = filtered.slice(0, limit).map((job) => {
    const overview = deriveJobOverview(job.id, seeds, { recentLimit: 0 });
    return {
      job_id: overview.job_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      operation_id: overview.operation_id,
      status: overview.status,
      progress: overview.progress,
      attempt: overview.attempt,
      created_by: overview.created_by,
      created_at: overview.created_at,
      started_at: overview.started_at,
      finished_at: overview.finished_at,
      result: overview.result,
      error: overview.error,
      counts: overview.counts,
    };
  });

  const byStatus: JobStatusCount[] = JOB_STATUSES.map((current) => ({
    status: current,
    count: statusCounts.get(current) ?? 0,
  }));

  return {
    jobs,
    total: filtered.length,
    by_status: byStatus,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/jobs` request. */
export function workspaceJobBoardQueryParams(
  options: WorkspaceJobBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    status: options.status,
    project_id: options.projectId,
    limit: options.limit,
  };
}
