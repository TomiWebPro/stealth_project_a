/**
 * Display models for the authoritative workspace upload board (C603 backend /
 * C605 mocks / C606 CI follow-up). Every value rendered by
 * `WorkspaceUploadBoardPanel` is derived here from the raw `WorkspaceUploadBoard`
 * payload so loading/error/missing/empty/populated states stay consistent across
 * mock and live transports and the JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / failed) and return
 * zero-filled, render-safe values. Status labels/tones, byte/recency formatting
 * and the short ticket id come from the canonical upload stats/overview helpers,
 * and the zero-filled status order mirrors the `UPLOAD_STATUSES` literal behind
 * `/workspace/uploads` — so this view cannot drift from `/uploads/stats` or
 * `/uploads/{id}/overview` (each board row reuses the overview derivation).
 */

import { UPLOAD_STATUSES } from "../../lib/uploadStats";
import type { WorkspaceUploadBoardOptions } from "../../lib/workspaceUploads";
import type {
  UploadOverviewCounts,
  UploadStatus,
  WorkspaceUploadBoard,
  WorkspaceUploadRow,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  formatBytes,
  uploadRelativeLabel,
  uploadStatusLabel,
  uploadStatusTone,
} from "./uploadStatsHelpers";
import { shortUploadOverviewId } from "./uploadOverviewHelpers";

/** Page-size chips offered above the board (all within the endpoint's 1..100 bound). */
export const WORKSPACE_UPLOAD_BOARD_LIMITS: readonly number[] = [10, 20, 50];

/** Status chips offered above the board; `undefined` means "all statuses". */
export const WORKSPACE_UPLOAD_BOARD_STATUS_FILTERS: readonly (UploadStatus | undefined)[] = [
  undefined,
  ...UPLOAD_STATUSES,
];

/** Hook query options from the active status filter, project scope and page size. */
export function buildWorkspaceUploadBoardOptions(
  status?: UploadStatus,
  projectId?: string,
  limit: number = 20,
): WorkspaceUploadBoardOptions {
  return {
    ...(status ? { status } : {}),
    ...(projectId ? { projectId } : {}),
    limit,
  };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  if (/[^aeiou]y$/.test(noun)) return `${value} ${noun.slice(0, -1)}ies`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

/** Friendly label for a filter chip (`undefined` is the unfiltered "All" chip). */
export function workspaceUploadBoardStatusChipLabel(status: UploadStatus | undefined): string {
  return status ? uploadStatusLabel(status) : "All";
}

/**
 * Compact per-ticket count line derived from the canonical single-upload
 * overview counts. All three buckets are shown (they are never bounded by the
 * page) and a missing row renders as an entirely zero-filled line.
 */
export function workspaceUploadBoardCountsLabel(row?: WorkspaceUploadRow): string {
  const counts: UploadOverviewCounts | undefined = row?.counts;
  return [
    plural(count(counts?.project_tickets), "project ticket"),
    plural(count(counts?.project_completed), "completed ticket"),
    `${formatBytes(counts?.project_bytes_uploaded)} uploaded`,
  ].join(" · ");
}

/** Render-ready row for one upload ticket on the board. */
export interface WorkspaceUploadBoardRowModel {
  readonly id: string;
  readonly uploadId: string;
  readonly uploadIdLabel: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly filename: string;
  readonly contentType: string;
  readonly status: UploadStatus;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone;
  readonly declaredSizeLabel: string;
  readonly sizeLabel: string;
  readonly remainingLabel: string;
  readonly progressPercent: number;
  readonly progressFraction: number;
  readonly expired: boolean;
  readonly countsLabel: string;
  readonly timestamp: string;
  readonly relativeTime: string;
  readonly expiresLabel: string;
}

/** Map the canonical board page to render-ready rows, preserving wire order. */
export function workspaceUploadBoardRows(
  board?: WorkspaceUploadBoard,
  now: number = Date.now(),
): readonly WorkspaceUploadBoardRowModel[] {
  const uploads: readonly WorkspaceUploadRow[] = board?.uploads ?? [];
  return uploads.map((row) => {
    const rawProgress =
      typeof row.progress === "number" && Number.isFinite(row.progress) ? row.progress : 0;
    const fraction = Math.min(1, Math.max(0, rawProgress));
    const filename = row.filename?.trim() || "Untitled upload";
    return {
      id: row.upload_id,
      uploadId: row.upload_id,
      uploadIdLabel: shortUploadOverviewId(row.upload_id),
      projectId: row.project_id,
      projectName: row.project_name?.trim() || "Unknown project",
      filename,
      contentType: row.content_type?.trim() || "Unknown type",
      status: row.status,
      statusLabel: uploadStatusLabel(row.status),
      statusTone: uploadStatusTone(row.status),
      declaredSizeLabel: formatBytes(row.declared_size),
      sizeLabel: formatBytes(row.size_bytes),
      remainingLabel: formatBytes(row.bytes_remaining),
      progressPercent: Math.round(fraction * 100),
      progressFraction: fraction,
      expired: Boolean(row.expired),
      countsLabel: workspaceUploadBoardCountsLabel(row),
      timestamp: row.created_at,
      relativeTime: formatRelative(row.created_at, now),
      expiresLabel: uploadRelativeLabel(row.expires_at, now),
    };
  });
}

export interface WorkspaceUploadBoardBreakdownChip {
  readonly key: UploadStatus;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled status breakdown describing the whole filtered scope. */
export function workspaceUploadBoardStatusBreakdown(
  board?: WorkspaceUploadBoard,
): readonly WorkspaceUploadBoardBreakdownChip[] {
  const buckets = board?.by_status ?? [];
  return UPLOAD_STATUSES.map((status) => ({
    key: status,
    label: uploadStatusLabel(status),
    count: count(buckets.find((bucket) => bucket?.status === status)?.count),
    tone: uploadStatusTone(status),
  }));
}

/** Header description from the visible rows and the untruncated scope total. */
export function workspaceUploadBoardSummary(
  rows: readonly WorkspaceUploadBoardRowModel[],
  total?: number,
): string {
  if (rows.length === 0) return "No upload tickets";
  const scope = count(total ?? rows.length);
  return `${plural(scope, "upload ticket")} in scope · latest: ${rows[0]?.filename ?? "—"}`;
}

/** True when the snapshot carries any ticket (the whole-scope count is authoritative). */
export function hasWorkspaceUploadBoardData(board?: WorkspaceUploadBoard): boolean {
  return count(board?.total) > 0 || (board?.uploads?.length ?? 0) > 0;
}

/** Scope- and filter-aware empty-state copy for the board. */
export function workspaceUploadBoardEmptyDescription(
  statusFiltered: boolean,
  projectScoped: boolean,
): string {
  if (statusFiltered) {
    return "No tickets match this status filter. Try a different status or clear it.";
  }
  return projectScoped
    ? "Upload tickets created for this project will appear here."
    : "Upload tickets will appear here as files are staged for ingestion.";
}

/** Compact relative "generated at" label for the board footer. */
export function workspaceUploadBoardGeneratedAtLabel(
  board?: WorkspaceUploadBoard,
  now: number = Date.now(),
): string {
  if (!board?.generated_at) return "";
  return formatRelative(board.generated_at, now);
}
