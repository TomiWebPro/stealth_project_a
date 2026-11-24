/**
 * Display models for the authoritative workspace event board (C611 backend /
 * C613 mocks / C614 CI follow-up). Every value rendered by
 * `WorkspaceEventBoardPanel` is derived here from the raw
 * `WorkspaceEventBoard` payload so loading/error/missing/empty/populated
 * states stay consistent across mock and live transports and the JSX stays free
 * of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Event-type order/labels/tones, job status
 * labels/tones, short job ids and whole-job counts come from the canonical
 * event helpers, and the zero-filled type order mirrors the `JOB_EVENT_TYPES`
 * literal behind `/workspace/events` — so this view cannot drift from
 * `/jobs/{job_id}/events/{seq}/overview` (each board row reuses that derivation).
 */

import { JOB_EVENT_TYPES } from "../../lib/eventStats";
import type { WorkspaceEventBoardOptions } from "../../lib/workspaceEvents";
import type {
  EventOverviewCounts,
  JobEventType,
  WorkspaceEventBoard,
  WorkspaceEventRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { eventFeedProgressPercent, eventFeedTone } from "./eventFeedHelpers";
import { eventJobLabel, eventTypeLabel } from "./eventStatsHelpers";
import { jobStatusLabel, jobStatusTone } from "./helpers";
import { queueOperationLabel } from "./jobQueueHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_EVENT_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Event-type chips offered above the board; `undefined` means "all types". */
export const WORKSPACE_EVENT_BOARD_TYPE_FILTERS: readonly (JobEventType | undefined)[] = [
  undefined,
  ...JOB_EVENT_TYPES,
];

/** Hook query options from the active type filter, project scope and page size. */
export function buildWorkspaceEventBoardOptions(
  type?: JobEventType,
  projectId?: string,
  limit: number = 20,
): WorkspaceEventBoardOptions {
  return {
    ...(type ? { type } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceEventBoardTypeChipLabel(type: JobEventType | undefined): string {
  return type ? eventTypeLabel(type) : "All";
}

/**
 * Compact whole-job count line derived from the canonical single-event overview
 * counts. Both the total and the error bucket are shown (they are never bounded
 * by the page) and a missing row renders as an entirely zero-filled line.
 */
export function workspaceEventBoardCountsLabel(row?: WorkspaceEventRow): string {
  const counts: EventOverviewCounts | undefined = row?.counts;
  const errorCount = (counts?.by_type ?? []).find(
    (bucket) => Boolean(bucket) && bucket.type === "error",
  )?.count;
  return `${plural(count(counts?.total), "event")} in job · ${plural(count(errorCount), "error")}`;
}

/** Whitespace-normalized message (or error message) preview for a compact row. */
export function workspaceEventBoardMessage(row: WorkspaceEventRow, max = 120): string {
  const raw = typeof row.message === "string" ? row.message : "";
  const error = row.error;
  const errorText = error && typeof error.message === "string" ? error.message : "";
  const source = raw.trim() ? raw : errorText;
  const normalized = source.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Render-ready row for one job event on the board. */
export interface WorkspaceEventBoardRowModel {
  readonly id: string;
  readonly jobId: string;
  readonly jobLabel: string;
  readonly seq: number;
  readonly type: JobEventType;
  readonly typeLabel: string;
  readonly tone: BadgeTone;
  readonly operationLabel: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone | undefined;
  readonly progressPercent: number | null;
  readonly message: string;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceEventBoardRows(
  board?: WorkspaceEventBoard,
  now: number = Date.now(),
): readonly WorkspaceEventBoardRowModel[] {
  const events: readonly WorkspaceEventRow[] = board?.events ?? [];
  return events.map((row) => ({
    id: `${row.job_id}:${row.seq}`,
    jobId: row.job_id,
    jobLabel: eventJobLabel(row.job_id),
    seq: row.seq,
    type: row.type,
    typeLabel: eventTypeLabel(row.type),
    tone: eventFeedTone(row.type),
    operationLabel: queueOperationLabel(row.operation_id),
    projectId: row.project_id,
    projectName: row.project_name?.trim() || "Unknown project",
    statusLabel: row.status ? jobStatusLabel(row.status) : "",
    statusTone: row.status ? jobStatusTone(row.status) : undefined,
    progressPercent: eventFeedProgressPercent(row.progress),
    message: workspaceEventBoardMessage(row),
    countsLabel: workspaceEventBoardCountsLabel(row),
    timestamp: row.timestamp,
    relativeTime: formatRelative(row.timestamp, now),
  }));
}

export interface WorkspaceEventBoardBreakdownChip {
  readonly key: JobEventType;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled event-type breakdown describing the whole filtered scope. */
export function workspaceEventBoardTypeBreakdown(
  board?: WorkspaceEventBoard,
): readonly WorkspaceEventBoardBreakdownChip[] {
  const buckets = board?.by_type ?? [];
  return JOB_EVENT_TYPES.map((type) => ({
    key: type,
    label: eventTypeLabel(type),
    count: count(buckets.find((bucket) => Boolean(bucket) && bucket.type === type)?.count),
    tone: eventFeedTone(type),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceEventBoardSummary(
  rows: readonly WorkspaceEventBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No events";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "event")} in scope · latest: ${rows[0]?.typeLabel ?? "—"}`;
}

/** True when the snapshot carries any event (the whole-scope count is authoritative). */
export function hasWorkspaceEventBoardData(board?: WorkspaceEventBoard): boolean {
  return count(board?.total) > 0 || (board?.events?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceEventBoardEmptyDescription(
  typeFiltered: boolean,
  projectScoped: boolean,
): string {
  if (typeFiltered) {
    return "No events match this type filter. Try a different type or clear it.";
  }
  return projectScoped
    ? "Events emitted by jobs in this project will appear here."
    : "Job events will appear here as work is submitted to the studio.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceEventBoardGeneratedAtLabel(
  board?: WorkspaceEventBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}
