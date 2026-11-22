/**
 * Display models for the authoritative version-domain overview (C496/C498/C499
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/versions/stats` and `/versions/feed` endpoints read, so the
 * version snapshot cannot drift from those views — this module mirrors that by
 * reusing their canonical display helpers (`versionStatsHelpers` and
 * `versionFeedHelpers`). Every value rendered by `VersionDomainOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_versions` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/versions/overview?project_id=`); an unknown project is a normalized 404
 * resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { VersionDomainOverviewOptions } from "../../lib/versionDomainOverview";
import type { VersionDomainOverview, VersionFeed, VersionStats } from "../../lib/types";
import {
  hasVersionStatsData,
  versionNumberRows,
  versionProjectRows,
  versionStatsCards,
  versionStatsGeneratedAtLabel,
  type VersionStatsCard,
} from "./versionStatsHelpers";
import { versionFeedRows, type VersionFeedRow } from "./versionFeedHelpers";

/** Default bounded page of recent version records (mirrors `lib/versionDomainOverview`). */
export const DEFAULT_VERSION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-version list. */
export const VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Normalized, render-ready row for the by-version and by-project breakdowns. */
export interface VersionDomainBreakdownRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  /** Human-readable secondary detail (e.g. distinct assets for a project). */
  readonly detail: string;
  /** Rounded share of all version records, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
}

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildVersionDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): VersionDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `VersionStats` view model so the stat, version, project and recency helpers can
 * be reused unchanged (and stay consistent with the stats panel).
 */
export function versionDomainOverviewAsStats(
  overview?: VersionDomainOverview | null,
): VersionStats {
  return {
    total_versions: nonNegativeCount(overview?.counts?.total_versions),
    total_assets: nonNegativeCount(overview?.counts?.total_assets),
    revisions: nonNegativeCount(overview?.counts?.revisions),
    by_version: overview?.by_version ?? [],
    by_project: overview?.by_project ?? [],
    newest_version_at: overview?.newest_version_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_versions` page onto the canonical
 * `VersionFeed` view model so the recent rows reuse the feed panel's labels,
 * type tones and recency. `total` is the whole-scope version count, never the
 * page size.
 */
export function versionDomainOverviewAsFeed(
  overview?: VersionDomainOverview | null,
): VersionFeed {
  return {
    items: overview?.recent_versions ?? [],
    total: nonNegativeCount(overview?.counts?.total_versions),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative version cards plus the number of recent records actually
 * present in this bounded page.
 */
export function versionDomainOverviewStatRows(
  overview?: VersionDomainOverview | null,
  now: number = Date.now(),
): VersionStatsCard[] {
  return [
    ...versionStatsCards(versionDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_versions ?? []).length),
      hint: "Versions in this page",
    },
  ];
}

/** Zero-filled version-number distribution, ascending, shared with the stats panel. */
export function versionDomainOverviewVersionRows(
  overview?: VersionDomainOverview | null,
): VersionDomainBreakdownRow[] {
  return versionNumberRows(versionDomainOverviewAsStats(overview)).map((row) => ({
    key: `version-${row.version}`,
    label: row.label,
    count: row.count,
    detail: `${row.count} records at ${row.label}`,
    percent: row.percent,
    fraction: row.fraction,
  }));
}

/**
 * Descending per-project version activity, shared with the stats panel. The
 * distinct-asset count is surfaced as the row's secondary detail.
 */
export function versionDomainOverviewProjectRows(
  overview?: VersionDomainOverview | null,
): VersionDomainBreakdownRow[] {
  return versionProjectRows(versionDomainOverviewAsStats(overview)).map((row) => ({
    key: row.projectId,
    label: row.label,
    count: row.versions,
    detail: `${row.assets} assets`,
    percent: row.percent,
    fraction: row.fraction,
  }));
}

/** Newest-first render-ready recent versions, shared with the feed panel. */
export function versionDomainOverviewRecentRows(
  overview?: VersionDomainOverview | null,
  now: number = Date.now(),
): readonly VersionFeedRow[] {
  return versionFeedRows(versionDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no version records. */
export function hasVersionDomainOverviewData(
  overview?: VersionDomainOverview | null,
): boolean {
  return hasVersionStatsData(versionDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function versionDomainOverviewGeneratedAtLabel(
  overview?: VersionDomainOverview | null,
  now: number = Date.now(),
): string {
  return versionStatsGeneratedAtLabel(versionDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope version counters. */
export function versionDomainOverviewSummary(overview?: VersionDomainOverview | null): string {
  const stats = versionDomainOverviewAsStats(overview);
  return `${stats.total_versions} versions · ${stats.total_assets} assets · ${stats.revisions} revisions`;
}

/** Scope-aware empty-state copy for the overview. */
export function versionDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Version records for assets in this project will appear here with counts, breakdowns and the newest entries."
    : "Asset version records will appear here across every project in the workspace with counts, breakdowns and the newest entries.";
}

/** Chip label for a recent-page size. */
export function versionDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
