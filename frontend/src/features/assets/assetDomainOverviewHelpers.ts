/**
 * Display models for the authoritative asset-domain overview (C474/C476/C477
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/assets/stats` and `/assets/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`assetStatsHelpers` and `assetFeedHelpers`). Every
 * value rendered by `AssetDomainOverviewPanel` is derived here so JSX stays free
 * of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_assets` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope.
 */

import type { AssetDomainOverviewOptions } from "../../lib/assetDomainOverview";
import type { AssetDomainOverview, AssetFeed, AssetStats } from "../../lib/types";
import {
  assetStatsCards,
  assetStatsGeneratedAtLabel,
  assetStatsRelativeLabel,
  assetStatusRows,
  assetTypeRows,
  formatBytes,
  hasAssetStatsData,
  type AssetStatsStat,
  type AssetStatusRow,
  type AssetTypeRow,
} from "./assetStatsHelpers";
import { assetFeedRows, type AssetFeedRow } from "./assetFeedHelpers";

/** Default bounded page of recent assets (mirrors `lib/assetDomainOverview`). */
export const DEFAULT_ASSET_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-asset list. */
export const ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildAssetDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): AssetDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `AssetStats` view model so the stat, type, status and recency helpers can be
 * reused unchanged (and stay consistent with the stats panel).
 */
export function assetDomainOverviewAsStats(
  overview?: AssetDomainOverview | null,
): AssetStats {
  return {
    total: nonNegativeCount(overview?.counts?.total),
    total_size_bytes: nonNegativeCount(overview?.counts?.total_size_bytes),
    total_versions: nonNegativeCount(overview?.counts?.total_versions),
    by_type: overview?.by_type ?? [],
    by_status: overview?.by_status ?? [],
    newest_asset_at: overview?.newest_asset_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_assets` page onto the canonical
 * `AssetFeed` view model so the recent rows reuse the feed panel's labels, tones
 * and recency. `total` is the whole-scope live-asset count, never the page size.
 */
export function assetDomainOverviewAsFeed(
  overview?: AssetDomainOverview | null,
): AssetFeed {
  return {
    items: overview?.recent_assets ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The three authoritative whole-scope inventory counters plus the newest-asset
 * recency and the number of recent assets actually present in this bounded page.
 */
export function assetDomainOverviewStatRows(
  overview?: AssetDomainOverview | null,
  now: number = Date.now(),
): AssetStatsStat[] {
  return [
    ...assetStatsCards(assetDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_assets ?? []).length),
      hint: "Assets in this page",
    },
  ];
}

/** Zero-filled asset-type distribution, shared with the stats panel. */
export function assetDomainOverviewTypeRows(
  overview?: AssetDomainOverview | null,
): AssetTypeRow[] {
  return assetTypeRows(assetDomainOverviewAsStats(overview));
}

/** Zero-filled lifecycle-status distribution, shared with the stats panel. */
export function assetDomainOverviewStatusRows(
  overview?: AssetDomainOverview | null,
): AssetStatusRow[] {
  return assetStatusRows(assetDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent assets, shared with the feed panel. */
export function assetDomainOverviewRecentRows(
  overview?: AssetDomainOverview | null,
  now: number = Date.now(),
): readonly AssetFeedRow[] {
  return assetFeedRows(assetDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasAssetDomainOverviewData(overview?: AssetDomainOverview | null): boolean {
  if (!overview) return false;
  return hasAssetStatsData(assetDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function assetDomainOverviewGeneratedAtLabel(
  overview?: AssetDomainOverview | null,
  now: number = Date.now(),
): string {
  return assetStatsGeneratedAtLabel(assetDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest asset, or an empty label. */
export function assetDomainOverviewNewestSignalLabel(
  overview?: AssetDomainOverview | null,
  now: number = Date.now(),
): string {
  return assetStatsRelativeLabel(overview?.newest_asset_at, now);
}

/** One-line summary derived from the whole-scope inventory counters. */
export function assetDomainOverviewSummary(overview?: AssetDomainOverview | null): string {
  const stats = assetDomainOverviewAsStats(overview);
  return `${stats.total} assets · ${formatBytes(stats.total_size_bytes)} · ${stats.total_versions} versions`;
}

/** Scope-aware empty-state copy for the overview. */
export function assetDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Assets registered in this project will appear here with inventory counts and the newest additions."
    : "Assets will appear here across every project in the workspace with inventory counts and the newest additions.";
}

/** Chip label for a recent-page size. */
export function assetDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
