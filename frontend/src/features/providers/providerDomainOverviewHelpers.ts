/**
 * Display models for the authoritative provider-domain overview (C517/C519/C520
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/providers/stats` and `/providers/feed` endpoints read, so the
 * overview cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`providerStatsHelpers` and
 * `providerFeedHelpers`). Every value rendered by `ProviderDomainOverviewPanel`
 * is derived here so JSX stays free of inline derivation and both transports
 * render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. Both location/status filters narrow the whole
 * snapshot; only the `providers` page is bounded by `limit`, while counts,
 * breakdowns and recency always describe the whole filtered scope.
 */

import type { ProviderDomainOverviewOptions } from "../../lib/providerDomainOverview";
import type {
  ProviderDomainOverview,
  ProviderFeed,
  ProviderLocation,
  ProviderStats,
  ProviderStatus,
} from "../../lib/types";
import {
  hasProviderStatsData,
  providerLocationRows,
  providerOperationRows,
  providerStatsCards,
  providerStatsGeneratedAtLabel,
  providerStatusRows,
  type ProviderLocationStatRow,
  type ProviderOperationStatRow,
  type ProviderStatsStat,
  type ProviderStatusStatRow,
} from "./providerStatsHelpers";
import { providerFeedRows, type ProviderFeedRow } from "./providerFeedHelpers";

/** Default bounded page of providers (mirrors `lib/providerDomainOverview`). */
export const DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT = 5;

/** Page-size chips offered above the recent-provider list (router bound 1..50). */
export const PROVIDER_DOMAIN_OVERVIEW_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active filters and provider page size. */
export function buildProviderDomainOverviewOptions(
  location: ProviderLocation | undefined,
  status: ProviderStatus | undefined,
  limit: number,
): ProviderDomainOverviewOptions {
  return {
    ...(location ? { location } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `ProviderStats` view model so the stat, status, location, operation and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function providerDomainOverviewAsStats(
  overview?: ProviderDomainOverview | null,
): ProviderStats {
  const counts = overview?.counts;
  return {
    total: nonNegativeCount(counts?.total_providers),
    available: nonNegativeCount(counts?.available),
    degraded: nonNegativeCount(counts?.degraded),
    unavailable: nonNegativeCount(counts?.unavailable),
    total_capabilities: nonNegativeCount(counts?.total_capabilities),
    unique_operations: nonNegativeCount(counts?.unique_operations),
    by_status: overview?.by_status ?? [],
    by_location: overview?.by_location ?? [],
    by_operation: overview?.by_operation ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `providers` page onto the canonical `ProviderFeed`
 * view model so the recent rows reuse the feed panel's labels and tones. `total`
 * is the whole-scope filtered provider count, never the page size.
 */
export function providerDomainOverviewAsFeed(
  overview?: ProviderDomainOverview | null,
): ProviderFeed {
  return {
    items: overview?.providers ?? [],
    total: nonNegativeCount(overview?.counts?.total_providers),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative whole-scope fleet cards plus the number of providers actually
 * present in this bounded page.
 */
export function providerDomainOverviewStatRows(
  overview?: ProviderDomainOverview | null,
): ProviderStatsStat[] {
  return [
    ...providerStatsCards(providerDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.providers ?? []).length),
      hint: "Providers in this page",
    },
  ];
}

/** Zero-filled health-status distribution, shared with the stats panel. */
export function providerDomainOverviewStatusRows(
  overview?: ProviderDomainOverview | null,
): ProviderStatusStatRow[] {
  return providerStatusRows(providerDomainOverviewAsStats(overview));
}

/** Zero-filled runtime-location distribution, shared with the stats panel. */
export function providerDomainOverviewLocationRows(
  overview?: ProviderDomainOverview | null,
): ProviderLocationStatRow[] {
  return providerLocationRows(providerDomainOverviewAsStats(overview));
}

/** Busiest-first per-operation coverage, shared with the stats panel. */
export function providerDomainOverviewOperationRows(
  overview?: ProviderDomainOverview | null,
): ProviderOperationStatRow[] {
  return providerOperationRows(providerDomainOverviewAsStats(overview));
}

/** Ascending `(name, provider_id)` render-ready provider page, shared with the feed panel. */
export function providerDomainOverviewRecentRows(
  overview?: ProviderDomainOverview | null,
): readonly ProviderFeedRow[] {
  return providerFeedRows(providerDomainOverviewAsFeed(overview));
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasProviderDomainOverviewData(
  overview?: ProviderDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasProviderStatsData(providerDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function providerDomainOverviewGeneratedAtLabel(
  overview?: ProviderDomainOverview | null,
  now: number = Date.now(),
): string {
  return providerStatsGeneratedAtLabel(providerDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope fleet counters. */
export function providerDomainOverviewSummary(
  overview?: ProviderDomainOverview | null,
): string {
  const stats = providerDomainOverviewAsStats(overview);
  return `${stats.total} providers · ${stats.available} available · ${stats.unique_operations} unique operations`;
}

/** Scope-aware empty-state copy for the overview. */
export function providerDomainOverviewEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No providers match the active filters. Try a different location or status, or clear them."
    : "Providers from the authoritative registry will appear here with fleet metrics and the newest additions.";
}

/** Chip label for a provider-page size. */
export function providerDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
