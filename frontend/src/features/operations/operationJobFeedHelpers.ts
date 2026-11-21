/**
 * Display models for the authoritative per-operation job feed (C349/C351/C352
 * follow-up). The backend derives this bounded, newest-first feed fresh from the
 * authoritative `JOBS` collection filtered to one catalog operation, reusing
 * the canonical `/jobs/feed` `JobFeedItem` projection so this drill-down cannot
 * disagree with the workspace-wide job feed or `/operations/{id}/stats`. The
 * mocks transport mirrors that derivation.
 *
 * This module only turns the raw `OperationJobFeed` payload into render-ready
 * values. Row mapping deliberately delegates to `jobFeedHelpers` so the two
 * feed views cannot drift, and every helper tolerates `undefined` (query not
 * settled or failed) and returns render-safe values, keeping JSX free of inline
 * derivation.
 */

import type { OperationJobFeedOptions } from "../../lib/operationJobFeed";
import type { JobStatus, OperationJobFeed, OperationSpec } from "../../lib/types";
import {
  JOB_FEED_LIMITS,
  JOB_FEED_STATUS_FILTERS,
  jobFeedGeneratedAtLabel,
  jobFeedRows,
  jobFeedStatusChipLabel,
  type JobFeedRow,
} from "../jobs/jobFeedHelpers";
import { humanizeOperationId } from "../jobs/jobStatsHelpers";
import { operationOptionLabel } from "./operationOverviewHelpers";

/** Rows reuse the canonical job-feed row projection (the wire item is identical). */
export type OperationJobFeedRow = JobFeedRow;

/** Page-size chips offered above the feed, shared with the workspace job feed. */
export const OPERATION_JOB_FEED_LIMITS: readonly number[] = JOB_FEED_LIMITS;

/** Status chips offered above the feed; `undefined` means "all statuses". */
export const OPERATION_JOB_FEED_STATUS_FILTERS: readonly (JobStatus | undefined)[] =
  JOB_FEED_STATUS_FILTERS;

/** Hook query options from the active project/status scope and page size. */
export function buildOperationJobFeedOptions(
  projectId: string | undefined,
  status: JobStatus | undefined,
  limit: number,
): OperationJobFeedOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

/** Human label for a status chip (`undefined` is the unfiltered "All" chip). */
export function operationJobFeedStatusChipLabel(status: JobStatus | undefined): string {
  return jobFeedStatusChipLabel(status);
}

/** Picker label for one catalog operation in the panel's operation selector. */
export function operationJobFeedOptionLabel(operation: OperationSpec): string {
  return operationOptionLabel(operation);
}

/** Human label for the selected operation id, used in the panel header. */
export function operationJobFeedTitle(operationId?: string | null): string {
  const id = operationId?.trim() || "";
  return id ? humanizeOperationId(id) : "Unknown operation";
}

/**
 * Map a canonical feed payload to render-ready rows via the canonical job-feed
 * mapper, preserving the backend's newest-first `(created_at, job_id)` order.
 */
export function operationJobFeedRows(
  feed: OperationJobFeed | undefined,
  now: number = Date.now(),
): readonly OperationJobFeedRow[] {
  return jobFeedRows(feed, now);
}

/**
 * Header description derived from the visible rows and the untruncated total;
 * `total` counts all jobs for the operation before the `limit` page is applied.
 */
export function operationJobFeedSummary(
  rows: readonly OperationJobFeedRow[],
  total?: number,
): string {
  if (rows.length === 0) return "No jobs for this operation";
  const count = total ?? rows.length;
  const latest = rows[0];
  return `${count} job${count === 1 ? "" : "s"} for this operation · latest: ${latest?.statusLabel ?? "—"}`;
}

/** Compact "generated at" label for the feed footer. */
export function operationJobFeedGeneratedAtLabel(
  feed: OperationJobFeed | undefined,
  now: number = Date.now(),
): string {
  return jobFeedGeneratedAtLabel(feed, now);
}

/** Scope- and filter-aware empty-state copy for the feed. */
export function operationJobFeedEmptyDescription(
  projectScoped: boolean,
  statusFiltered: boolean,
): string {
  if (statusFiltered) {
    return "No jobs for this operation match this status filter. Try a different status or clear it.";
  }
  return projectScoped
    ? "Jobs for this operation submitted in this project will appear here."
    : "Jobs will appear here as this operation is executed.";
}

/** True when the snapshot carries at least one job for the selected operation. */
export function hasOperationJobFeedData(feed: OperationJobFeed | undefined): boolean {
  if (!feed) return false;
  return (feed.items?.length ?? 0) > 0 || (feed.total ?? 0) > 0;
}
