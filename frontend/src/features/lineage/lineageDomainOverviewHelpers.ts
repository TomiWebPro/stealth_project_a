/**
 * Display models for the authoritative lineage-domain overview (C525/C527/C528
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/lineage/stats` and `/lineage/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`lineageStatsHelpers` and `lineageFeedHelpers`).
 * Every value rendered by `LineageDomainOverviewPanel` is derived here so JSX
 * stays free of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_relationships`
 * page is bounded by `recent_limit`; counts, breakdowns and recency always
 * describe the whole filtered scope.
 */

import type { LineageDomainOverviewOptions } from "../../lib/lineageDomainOverview";
import type { LineageDomainOverview, LineageFeed, LineageStats } from "../../lib/types";
import { lineageFeedRows, type LineageFeedRow } from "./lineageFeedHelpers";
import {
  hasLineageStatsData,
  lineageProjectRows,
  lineageStatsCards,
  lineageStatsGeneratedAtLabel,
  lineageStatsRelativeLabel,
  lineageTypeRows,
  type LineageProjectRow,
  type LineageStat,
  type LineageTypeRow,
} from "./lineageStatsHelpers";

/** Default bounded page of recent relationships (mirrors `lib/lineageDomainOverview`). */
export const DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-relationship list (router bound 1..50). */
export const LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildLineageDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): LineageDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `LineageStats` view model so the type/project distribution, stat-card and
 * recency helpers can be reused unchanged (and stay consistent with the stats
 * panel).
 */
export function lineageDomainOverviewAsStats(
  overview?: LineageDomainOverview | null,
): LineageStats {
  return {
    total_relationships: nonNegativeCount(overview?.counts?.total_relationships),
    total_linked_assets: nonNegativeCount(overview?.counts?.total_linked_assets),
    by_type: overview?.by_type ?? [],
    by_project: overview?.by_project ?? [],
    newest_relationship_at: overview?.newest_relationship_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_relationships` page onto the canonical
 * `LineageFeed` view model so the recent rows reuse the feed panel's labels,
 * tones and recency. `total` is the whole-scope relationship count, never the
 * page size.
 */
export function lineageDomainOverviewAsFeed(
  overview?: LineageDomainOverview | null,
): LineageFeed {
  return {
    items: overview?.recent_relationships ?? [],
    total: nonNegativeCount(overview?.counts?.total_relationships),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Authoritative whole-scope counters plus the number of relationships actually
 * present in this bounded page.
 */
export function lineageDomainOverviewStatRows(
  overview?: LineageDomainOverview | null,
): LineageStat[] {
  return [
    ...lineageStatsCards(lineageDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_relationships ?? []).length),
      hint: "Links in this page",
    },
  ];
}

/** Zero-filled relationship-type distribution, shared with the stats panel. */
export function lineageDomainOverviewTypeRows(
  overview?: LineageDomainOverview | null,
): LineageTypeRow[] {
  return lineageTypeRows(lineageDomainOverviewAsStats(overview));
}

/** Per-project relationship counts, shared with the stats panel. */
export function lineageDomainOverviewProjectRows(
  overview?: LineageDomainOverview | null,
  limit: number = 5,
): LineageProjectRow[] {
  return lineageProjectRows(lineageDomainOverviewAsStats(overview), limit);
}

/** Newest-first render-ready recent relationships, shared with the feed panel. */
export function lineageDomainOverviewRecentRows(
  overview?: LineageDomainOverview | null,
  now: number = Date.now(),
): readonly LineageFeedRow[] {
  return lineageFeedRows(lineageDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasLineageDomainOverviewData(
  overview?: LineageDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasLineageStatsData(lineageDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function lineageDomainOverviewGeneratedAtLabel(
  overview?: LineageDomainOverview | null,
  now: number = Date.now(),
): string {
  return lineageStatsGeneratedAtLabel(lineageDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest relationship, or an empty label. */
export function lineageDomainOverviewNewestLabel(
  overview?: LineageDomainOverview | null,
  now: number = Date.now(),
): string {
  return lineageStatsRelativeLabel(overview?.newest_relationship_at, now);
}

/** One-line summary derived from the whole-scope relationship counters. */
export function lineageDomainOverviewSummary(
  overview?: LineageDomainOverview | null,
): string {
  const stats = lineageDomainOverviewAsStats(overview);
  return `${stats.total_relationships} relationships · ${stats.total_linked_assets} linked assets`;
}

/** Scope-aware empty-state copy for the overview. */
export function lineageDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Asset relationships between assets in this project will appear here as they are derived and linked."
    : "Typed asset relationships will appear here as assets are derived and linked across the workspace.";
}

/** Chip label for a recent-page size. */
export function lineageDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
