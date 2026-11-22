/**
 * Display models for the authoritative upload-domain overview (C504/C506/C507
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/uploads/stats` and `/uploads/feed` endpoints read, so the upload
 * snapshot cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`uploadStatsHelpers` and `uploadFeedHelpers`).
 * Every value rendered by `UploadDomainOverviewPanel` is derived here so JSX stays
 * free of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_uploads` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/uploads/overview?project_id=`); an unknown project is a normalized 404
 * resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { UploadDomainOverviewOptions } from "../../lib/uploadDomainOverview";
import type { UploadDomainOverview, UploadFeed, UploadStats } from "../../lib/types";
import {
  formatBytes,
  hasUploadStatsData,
  uploadProjectRows,
  uploadStatsCards,
  uploadStatsGeneratedAtLabel,
  uploadStatusRows,
  type UploadProjectRow,
  type UploadStatsCard,
  type UploadStatusRow,
} from "./uploadStatsHelpers";
import { uploadFeedRows, type UploadFeedRow } from "./uploadFeedHelpers";

/** Default bounded page of recent upload tickets (mirrors `lib/uploadDomainOverview`). */
export const DEFAULT_UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-ticket list. */
export const UPLOAD_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildUploadDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): UploadDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `UploadStats` view model so the card, status, project and recency helpers can
 * be reused unchanged (and stay consistent with the stats panel).
 */
export function uploadDomainOverviewAsStats(
  overview?: UploadDomainOverview | null,
): UploadStats {
  return {
    total_tickets: nonNegativeCount(overview?.counts?.total_tickets),
    pending: nonNegativeCount(overview?.counts?.pending),
    completed: nonNegativeCount(overview?.counts?.completed),
    bytes_uploaded: nonNegativeCount(overview?.counts?.bytes_uploaded),
    by_status: overview?.by_status ?? [],
    by_project: overview?.by_project ?? [],
    newest_upload_at: overview?.newest_upload_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_uploads` page onto the canonical
 * `UploadFeed` view model so the recent rows reuse the feed panel's labels and
 * recency. `total` is the whole-scope ticket count, never the page size.
 */
export function uploadDomainOverviewAsFeed(
  overview?: UploadDomainOverview | null,
): UploadFeed {
  return {
    items: overview?.recent_uploads ?? [],
    total: nonNegativeCount(overview?.counts?.total_tickets),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative upload cards plus the number of recent tickets actually
 * present in this bounded page.
 */
export function uploadDomainOverviewStatRows(
  overview?: UploadDomainOverview | null,
  now: number = Date.now(),
): UploadStatsCard[] {
  return [
    ...uploadStatsCards(uploadDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_uploads ?? []).length),
      hint: "Tickets in this page",
    },
  ];
}

/** Zero-filled pending/complete distribution, shared with the stats panel. */
export function uploadDomainOverviewStatusRows(
  overview?: UploadDomainOverview | null,
): UploadStatusRow[] {
  return uploadStatusRows(uploadDomainOverviewAsStats(overview));
}

/** Descending per-project ticket activity, shared with the stats panel. */
export function uploadDomainOverviewProjectRows(
  overview?: UploadDomainOverview | null,
): UploadProjectRow[] {
  return uploadProjectRows(uploadDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent tickets, shared with the feed panel. */
export function uploadDomainOverviewRecentRows(
  overview?: UploadDomainOverview | null,
  now: number = Date.now(),
): readonly UploadFeedRow[] {
  return uploadFeedRows(uploadDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no ticket activity. */
export function hasUploadDomainOverviewData(
  overview?: UploadDomainOverview | null,
): boolean {
  return hasUploadStatsData(uploadDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function uploadDomainOverviewGeneratedAtLabel(
  overview?: UploadDomainOverview | null,
  now: number = Date.now(),
): string {
  return uploadStatsGeneratedAtLabel(uploadDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope ticket counters. */
export function uploadDomainOverviewSummary(overview?: UploadDomainOverview | null): string {
  const stats = uploadDomainOverviewAsStats(overview);
  return `${stats.total_tickets} tickets · ${stats.pending} pending · ${formatBytes(stats.bytes_uploaded)} uploaded`;
}

/** Scope-aware empty-state copy for the overview. */
export function uploadDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Upload tickets created for this project will appear here with counts, breakdowns and the newest entries."
    : "Upload tickets will appear here across every project in the workspace with counts, breakdowns and the newest entries.";
}

/** Chip label for a recent-page size. */
export function uploadDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
