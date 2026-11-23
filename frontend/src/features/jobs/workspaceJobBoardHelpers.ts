/**
 * Display models for the authoritative workspace job board (C593/C594/C595
 * follow-up). Every value rendered by `WorkspaceJobBoardPanel` is derived here
 * from the raw `WorkspaceJobBoard` payload so loading/error/missing/empty/
 * populated states stay consistent across mock and live transports and the JSX
 * stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Status labels, tones and the zero-filled
 * breakdown order are reused from the canonical job helpers and the
 * `/workspace/jobs` contract literal, so this view cannot drift from the job
 * feed, `/jobs/{id}/overview` or `/jobs/stats`.
 */

import { JOB_STATUSES } from "../../lib/jobStats";
import type { WorkspaceJobBoardOptions } from "../../lib/workspaceJobs";
import { DEFAULT_WORKSPACE_JOB_BOARD_LIMIT } from "../../lib/workspaceJobs";
import type {
  JobOverviewCounts,
  JobStatus,
  WorkspaceJobBoard,
  WorkspaceJobRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { jobStatusLabel, jobStatusTone } from "./helpers";
import { queueOperationLabel } from "./jobQueueHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_JOB_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Status chips offered above the board; `undefined` means "all statuses". */
export const WORKSPACE_JOB_BOARD_STATUS_FILTERS: readonly (JobStatus | undefined)[] = [
  undefined,
  ...JOB_STATUSES,
];

/** Hook query options from the active status filter, project scope and page size. */
export function buildWorkspaceJobBoardOptions(
  status?: JobStatus,
  projectId?: string,
  limit: number = DEFAULT_WORKSPACE_JOB_BOARD_LIMIT,
): WorkspaceJobBoardOptions {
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
export function workspaceJobBoardStatusChipLabel(status: JobStatus | undefined): string {
  return status ? jobStatusLabel(status) : "All";
}

/** Defensive 0..100 percent for a job's 0..1 progress value. */
export function workspaceJobBoardProgressPercent(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.round(Math.min(1, Math.max(0, progress)) * 100);
}

/** Compact attempt label, defensive for malformed values. */
export function workspaceJobBoardAttemptLabel(attempt: number): string {
  return Number.isFinite(attempt) && attempt >= 1
    ? `attempt ${Math.trunc(attempt)}`
    : "attempt ?";
}

/** Compact event/retry count line for one board row (canonical overview counts). */
export function workspaceJobBoardCountsLabel(counts?: JobOverviewCounts): string {
  return [
    plural(count(counts?.events), "event"),
    plural(count(counts?.retries), "retry"),
  ].join(" · ");
}

/** Short excerpt of a failed job's message, or an empty string when healthy. */
export function workspaceJobBoardErrorExcerpt(row?: WorkspaceJobRow): string {
  const message = row?.error?.message?.trim();
  return message ?? "";
}

export interface WorkspaceJobBoardRowModel {
  readonly id: string;
  readonly jobId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly operationId: string;
  readonly operationLabel: string;
  readonly status: JobStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly progressPercent: number;
  readonly attemptLabel: string;
  readonly countsLabel: string;
  readonly errorExcerpt: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceJobBoardRows(
  board?: WorkspaceJobBoard,
  now: number = Date.now(),
): readonly WorkspaceJobBoardRowModel[] {
  const jobs: readonly WorkspaceJobRow[] = board?.jobs ?? [];
  return jobs.map((row) => ({
    id: row.job_id,
    jobId: row.job_id,
    projectId: row.project_id,
    projectName: row.project_name?.trim() || "Unknown project",
    operationId: row.operation_id,
    operationLabel: queueOperationLabel(row.operation_id),
    status: row.status,
    statusLabel: jobStatusLabel(row.status),
    statusTone: jobStatusTone(row.status) ?? "neutral",
    progressPercent: workspaceJobBoardProgressPercent(row.progress),
    attemptLabel: workspaceJobBoardAttemptLabel(row.attempt),
    countsLabel: workspaceJobBoardCountsLabel(row.counts),
    errorExcerpt: workspaceJobBoardErrorExcerpt(row),
    timestamp: row.created_at,
    relativeTime: formatRelative(row.created_at, now),
  }));
}

export interface WorkspaceJobBoardBreakdownChip {
  readonly key: JobStatus;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled status breakdown describing the whole filtered scope. */
export function workspaceJobBoardStatusBreakdown(
  board?: WorkspaceJobBoard,
): readonly WorkspaceJobBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return JOB_STATUSES.map((status) => ({
    key: status,
    label: jobStatusLabel(status),
    count: count(buckets.find((bucket) => bucket.status === status)?.count),
    tone: jobStatusTone(status) ?? "neutral",
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceJobBoardSummary(
  rows: readonly WorkspaceJobBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No jobs";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "job")} in scope · latest: ${rows[0]?.operationLabel ?? "—"}`;
}

/** True when the snapshot carries any job (the whole-scope count is authoritative). */
export function hasWorkspaceJobBoardData(board?: WorkspaceJobBoard): boolean {
  return count(board?.total) > 0 || (board?.jobs?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceJobBoardEmptyDescription(
  statusFiltered: boolean,
  projectScoped: boolean,
): string {
  if (statusFiltered) {
    return "No jobs match this status filter. Try a different status or clear it.";
  }
  return projectScoped
    ? "Jobs submitted in this project will appear here."
    : "Jobs will appear here as work is submitted to the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceJobBoardGeneratedAtLabel(
  board?: WorkspaceJobBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}
