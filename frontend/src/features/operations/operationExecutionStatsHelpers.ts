/**
 * Display models for the authoritative per-operation execution statistics
 * (C345/C347/C348 follow-up). Every value rendered by
 * `OperationExecutionStatsPanel` is derived here from the raw
 * `OperationExecutionStats` payload so empty, partial and populated states stay
 * consistent across mock and live transports and JSX stays free of inline
 * derivation.
 *
 * The canonical job-stats rules (status order/label/tone, success rate and mean
 * duration formatting) are reused so this view cannot drift from the
 * workspace-wide job statistics panels. All helpers tolerate `undefined`
 * (query not settled / error) and return zero-filled, render-safe values.
 */

import type { JobStatus, OperationExecutionStats, OperationSpec } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { jobStatusLabel, jobStatusTone } from "../jobs/helpers";
import {
  formatDurationSeconds,
  formatSuccessRate,
  humanizeOperationId,
} from "../jobs/jobStatsHelpers";
import { operationOptionLabel } from "./operationOverviewHelpers";

export interface OperationExecutionStatCard {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

export interface OperationExecutionStatusRow {
  readonly status: JobStatus;
  readonly label: string;
  readonly count: number;
  /** Rounded share of all jobs for this operation, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
  readonly tone: BadgeTone;
}

/** Same canonical order used by `jobStatsHelpers` so the two views agree. */
const STATUS_ORDER: readonly JobStatus[] = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "canceled",
];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Counter with a finite, non-negative value (zero-filled for missing data). */
export function executionCount(value?: number | null): number {
  return value !== null && value !== undefined && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

/** Picker label for one catalog operation in the panel's operation selector. */
export function operationExecutionOptionLabel(operation: OperationSpec): string {
  return operationOptionLabel(operation);
}

/** Human label for the selected operation id, used in the header. */
export function operationExecutionTitle(operationId?: string | null): string {
  const id = operationId?.trim() || "";
  return id ? humanizeOperationId(id) : "Unknown operation";
}

/** The five authoritative counters, in a stable display order. */
export function operationExecutionStatCards(
  stats?: OperationExecutionStats,
): OperationExecutionStatCard[] {
  return [
    {
      key: "total",
      label: "Jobs run",
      value: String(executionCount(stats?.total)),
      hint: "For this operation",
    },
    {
      key: "in_flight",
      label: "In flight",
      value: String(executionCount(stats?.in_flight)),
      hint: "Queued + running",
    },
    {
      key: "completed",
      label: "Completed",
      value: String(executionCount(stats?.completed)),
      hint: "Terminal + canceled",
    },
    {
      key: "success_rate",
      label: "Success rate",
      value: formatSuccessRate(stats?.success_rate),
      hint: "Of terminal jobs",
    },
    {
      key: "avg_duration",
      label: "Avg duration",
      value: formatDurationSeconds(stats?.average_duration_seconds),
      hint: "Timed jobs",
    },
  ];
}

/** Zero-filled lifecycle-status distribution with a share per status. */
export function operationExecutionStatusRows(
  stats?: OperationExecutionStats,
): OperationExecutionStatusRow[] {
  const counts = new Map<string, number>();
  for (const entry of stats?.by_status ?? []) {
    if (entry && Number.isFinite(entry.count)) counts.set(entry.status, entry.count);
  }
  const total = STATUS_ORDER.reduce((sum, status) => sum + (counts.get(status) ?? 0), 0);
  return STATUS_ORDER.map((status) => {
    const count = counts.get(status) ?? 0;
    const fraction = total > 0 ? count / total : 0;
    return {
      status,
      label: jobStatusLabel(status),
      count,
      fraction: clamp01(fraction),
      percent: Math.round(clamp01(fraction) * 100),
      tone: jobStatusTone(status),
    };
  });
}

/** Terminal outcome badges with a tone that reflects the failure balance. */
export function operationExecutionOutcome(
  stats?: OperationExecutionStats,
): { readonly succeeded: number; readonly failed: number; readonly canceled: number; readonly tone: BadgeTone } {
  const succeeded = executionCount(stats?.succeeded);
  const failed = executionCount(stats?.failed);
  const canceled = executionCount(stats?.canceled);
  let tone: BadgeTone = "neutral";
  if (failed === 0 && succeeded > 0) tone = "success";
  else if (failed > succeeded) tone = "danger";
  else if (succeeded > 0) tone = "warning";
  return { succeeded, failed, canceled, tone };
}

/** True when the snapshot carries at least one job or lifecycle bucket. */
export function hasOperationExecutionStatsData(stats?: OperationExecutionStats): boolean {
  if (!stats) return false;
  return (
    executionCount(stats.total) > 0 ||
    executionCount(stats.in_flight) > 0 ||
    executionCount(stats.completed) > 0 ||
    (stats.by_status?.length ?? 0) > 0
  );
}

/** Compact relative recency of the newest job, or an empty string when absent. */
export function operationExecutionNewestJobLabel(
  stats?: OperationExecutionStats,
  now: number = Date.now(),
): string {
  if (!stats?.newest_job_at) return "";
  return formatRelative(stats.newest_job_at, now);
}

/** Compact relative "generated at" label for the snapshot footer. */
export function operationExecutionGeneratedAtLabel(
  stats?: OperationExecutionStats,
  now: number = Date.now(),
): string {
  if (!stats?.generated_at) return "";
  return formatRelative(stats.generated_at, now);
}
