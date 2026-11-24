/**
 * Display models for the authoritative workspace retry board (C631 backend /
 * C632 mocks / C633 CI follow-up). Every value rendered by
 * `WorkspaceRetryBoardPanel` is derived here from the raw `WorkspaceRetryBoard`
 * payload so loading/error/missing/empty/populated states stay consistent across
 * mock and live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Status labels/tones, the canonical status
 * order and the zero-filled `by_status` breakdown are reused from the same
 * canonical retry/job helpers the `/retries/*` views use, so this board cannot
 * drift from the retry feed, `/retries/stats` or `/retries/{job_id}/overview`.
 */

import { JOB_STATUSES } from "../../lib/retryStats";
import { DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT } from "../../lib/workspaceRetries";
import type { WorkspaceRetriesBoardOptions } from "../../lib/workspaceRetries";
import type {
  JobStatus,
  RetryOverviewCounts,
  WorkspaceRetryBoard,
  WorkspaceRetryRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { jobStatusLabel, jobStatusTone } from "./helpers";
import { queueOperationLabel } from "./jobQueueHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_RETRY_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Status chips offered above the board; `undefined` means "all statuses". */
export const WORKSPACE_RETRY_BOARD_STATUS_FILTERS: readonly (JobStatus | undefined)[] = [
  undefined,
  ...JOB_STATUSES,
];

/** Hook query options from the active status filter, project scope and page size. */
export function buildWorkspaceRetryBoardOptions(
  status?: JobStatus,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT,
): WorkspaceRetriesBoardOptions {
  return {
    ...(status ? { status } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceRetryBoardStatusChipLabel(status: JobStatus | undefined): string {
  return status ? jobStatusLabel(status) : "All";
}

/** Compact number of retries for one job, defensive for malformed values. */
export function workspaceRetryBoardRetriesLabel(retries: number): string {
  return plural(count(retries), "retry");
}

/** Compact attempt label, defensive for malformed values. */
export function workspaceRetryBoardAttemptLabel(attempt: number): string {
  return Number.isFinite(attempt) && attempt >= 1 ? `attempt ${Math.trunc(attempt)}` : "attempt ?";
}

/** Canonical overview counts line for one board row (whole-project + workspace totals). */
export function workspaceRetryBoardCountsLabel(counts?: RetryOverviewCounts): string {
  return [
    plural(count(counts?.project_retries), "retry"),
    plural(count(counts?.project_jobs), "project job"),
    plural(count(counts?.total_retries), "total retry"),
  ].join(" · ");
}

export interface WorkspaceRetryBoardRowModel {
  readonly id: string;
  readonly jobId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly operationId: string;
  readonly operationLabel: string;
  readonly status: JobStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly attemptLabel: string;
  readonly retriesLabel: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceRetryBoardRows(
  board?: WorkspaceRetryBoard,
  now: number = Date.now(),
): readonly WorkspaceRetryBoardRowModel[] {
  const retries: readonly WorkspaceRetryRow[] = board?.retries ?? [];
  return retries.map((row) => ({
    id: row.job_id,
    jobId: row.job_id,
    projectId: row.project_id,
    projectName: row.project_name?.trim() || "Unknown project",
    operationId: row.operation_id,
    operationLabel: queueOperationLabel(row.operation_id),
    status: row.status,
    statusLabel: jobStatusLabel(row.status),
    statusTone: jobStatusTone(row.status) ?? "neutral",
    attemptLabel: workspaceRetryBoardAttemptLabel(row.attempt),
    retriesLabel: workspaceRetryBoardRetriesLabel(row.retries),
    countsLabel: workspaceRetryBoardCountsLabel(row.counts),
    timestamp: row.retried_at,
    relativeTime: formatRelative(row.retried_at, now),
  }));
}

export interface WorkspaceRetryBoardBreakdownChip {
  readonly key: JobStatus;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled status breakdown describing the whole filtered scope. */
export function workspaceRetryBoardStatusBreakdown(
  board?: WorkspaceRetryBoard,
): readonly WorkspaceRetryBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return JOB_STATUSES.map((status) => ({
    key: status,
    label: jobStatusLabel(status),
    count: count(buckets.find((bucket) => bucket.status === status)?.jobs),
    tone: jobStatusTone(status) ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceRetryBoardSummary(
  rows: readonly WorkspaceRetryBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No retried jobs";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "retry")} in scope · latest: ${rows[0]?.operationLabel ?? "—"}`;
}

/** True when the snapshot carries any retried job (the whole-scope count is authoritative). */
export function hasWorkspaceRetryBoardData(board?: WorkspaceRetryBoard): boolean {
  return count(board?.total) > 0 || (board?.retries?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceRetryBoardEmptyDescription(
  statusFiltered: boolean,
  projectScoped: boolean,
): string {
  if (statusFiltered) {
    return "No retried jobs match this status filter. Try a different status or clear it.";
  }
  return projectScoped
    ? "Jobs retried in this project will appear here."
    : "Retries will appear here as jobs are retried across the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceRetryBoardGeneratedAtLabel(
  board?: WorkspaceRetryBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}
