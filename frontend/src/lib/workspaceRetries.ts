/**
 * Authoritative workspace retry-board derivation + query helpers (C631 follow-up).
 *
 * The backend (`WorkspaceRetriesRepository`) keeps no second index: it pages over
 * the same authoritative retry feed that backs `/retries/feed` and
 * `/retries/stats`, and composes every row from the canonical
 * `RetryOverviewRepository.overview` derivation, so the board cannot drift from
 * `/retries/{job_id}/overview`. The zero-filled status breakdown uses the same
 * canonical `JobStatus` literal and `RetryStatusCount` wire shape as
 * `/retries/stats`. Every read is fresh on every call.
 *
 * Retries arrive newest-first with a deterministic `(retried_at, job_id)`
 * tie-break from the authoritative feed (orphan ledger entries with a missing
 * job are skipped). Optional `status`/`project_id` filters narrow the scope;
 * `total` and the zero-filled `by_status` breakdown describe the whole filtered
 * scope and are never bounded by `limit` — only `retries` is a bounded page.
 *
 * `lib/workspaceRetries` reproduces that composition from the shared mock seeds
 * — reusing the canonical retry-feed and single-retry-overview helpers — so
 * mock mode stays at parity with live `/workspace/retries` and the parity guard
 * can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { deriveRetryFeed } from "./retryFeed";
import { deriveRetryOverview } from "./retryOverview";
import { JOB_STATUSES } from "./retryStats";
import type { JobRetryRecord } from "./retryStats";
import type {
  Job,
  JobStatus,
  Project,
  RetryStatusCount,
  WorkspaceRetryBoard,
  WorkspaceRetryRow,
} from "./types";

/** Optional filters mirrored from the authoritative `/workspace/retries` endpoint. */
export interface WorkspaceRetriesBoardOptions {
  readonly status?: JobStatus;
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceRetriesBoardSeeds {
  readonly retries: readonly JobRetryRecord[];
  readonly jobs: readonly Job[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional status/project id and `limit` bounds (ge=1, le=100)
 * so mock and live fail identically with the shared normalized 422 envelope. An
 * unknown project id is a 404 checked by the feed derivation against the seeds.
 */
export function validateWorkspaceRetriesBoardArgs(
  options: WorkspaceRetriesBoardOptions = {},
): void {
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
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > MAX_BOARD_LIMIT)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Retry board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * newest-first retry feed over the authoritative stores (unbounded here, with the
 * optional project filter applied), apply the optional status filter, count the
 * whole filtered scope into zero-filled `by_status` buckets, then compose a
 * bounded page from the canonical single-retry overview derivation (with no
 * sibling page, since that is not part of a board row). An empty scope yields a
 * zero-filled board with an empty page (never an error).
 */
export function deriveWorkspaceRetries(
  seeds: WorkspaceRetriesBoardSeeds,
  options: WorkspaceRetriesBoardOptions = {},
): WorkspaceRetryBoard {
  const { status, projectId, limit = DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT } = options;

  const feed = deriveRetryFeed(seeds.retries, seeds.jobs, seeds.projects, seeds.now, {
    ...(projectId !== undefined ? { projectId } : {}),
    limit: Number.MAX_SAFE_INTEGER,
  });
  const items = (feed.items ?? []).filter(
    (item) => status === undefined || item.status === status,
  );

  const statusCounts = new Map<string, number>();
  for (const item of items) {
    statusCounts.set(item.status, (statusCounts.get(item.status) ?? 0) + 1);
  }
  const byStatus: RetryStatusCount[] = JOB_STATUSES.map((current) => ({
    status: current,
    jobs: statusCounts.get(current) ?? 0,
  }));

  const retries: WorkspaceRetryRow[] = items.slice(0, limit).map((item) => {
    const overview = deriveRetryOverview(item.job_id, seeds, { recentLimit: 0 });
    return {
      job_id: overview.job_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      operation_id: overview.operation_id,
      status: overview.status,
      attempt: overview.attempt,
      retries: overview.retries,
      retried_at: overview.retried_at,
      counts: overview.counts,
    };
  });

  return {
    retries,
    total: items.length,
    by_status: byStatus,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/retries` request. */
export function workspaceRetriesBoardQueryParams(
  options: WorkspaceRetriesBoardOptions = {},
): Record<string, string | number | undefined> {
  return {
    status: options.status,
    project_id: options.projectId,
    limit: options.limit,
  };
}
