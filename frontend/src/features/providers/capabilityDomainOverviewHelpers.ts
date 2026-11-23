/**
 * Display models for the authoritative capability-domain overview (C545/C547/C548
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/capabilities/stats` and `/capabilities/feed` endpoints read, so the
 * overview cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`capabilityStatsHelpers` and
 * `capabilityFeedHelpers`). Every value rendered by
 * `CapabilityDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined`/`null` (query not settled / error / empty scope)
 * and return zero-filled, render-safe values. Both location/status filters narrow
 * the whole snapshot; only the `capabilities` page is bounded by `limit`, while
 * counts, breakdowns and recency always describe the whole filtered scope.
 */

import type { CapabilityDomainOverviewOptions } from "../../lib/capabilityDomainOverview";
import type {
  CapabilityDomainOverview,
  CapabilityFeed,
  CapabilityStats,
} from "../../lib/types";
import { capabilityFeedRows, type CapabilityFeedRow } from "./capabilityFeedHelpers";
import {
  capabilityAdvertisementCoverage,
  capabilityLocationRows,
  capabilitySchemaCoverage,
  capabilityStatsCards,
  capabilityStatsGeneratedAtLabel,
  capabilityStatusRows,
  hasCapabilityStatsData,
  type CapabilityStatsBucketRow,
  type CapabilityStatsCard,
  type CapabilityStatsCoverage,
} from "./capabilityStatsHelpers";

/** Default bounded capability page (mirrors `lib/capabilityDomainOverview`). */
export const DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT = 5;

/** Page-size chips offered above the capability page (router bound 1..50). */
export const CAPABILITY_DOMAIN_OVERVIEW_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active filters and capability page size. */
export function buildCapabilityDomainOverviewOptions(
  location: CapabilityDomainOverviewOptions["location"],
  status: CapabilityDomainOverviewOptions["status"],
  limit: number,
): CapabilityDomainOverviewOptions {
  return {
    ...(location ? { location } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `CapabilityStats` view model so the stat, status, location, coverage and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function capabilityDomainOverviewAsStats(
  overview?: CapabilityDomainOverview | null,
): CapabilityStats {
  const counts = overview?.counts;
  return {
    total: nonNegativeCount(counts?.total),
    in_catalog: nonNegativeCount(counts?.in_catalog),
    provider_only: nonNegativeCount(counts?.provider_only),
    advertised: nonNegativeCount(counts?.advertised),
    unadvertised: nonNegativeCount(counts?.unadvertised),
    schema_aligned: nonNegativeCount(counts?.schema_aligned),
    schema_drifted: nonNegativeCount(counts?.schema_drifted),
    by_status: overview?.by_status ?? [],
    by_location: overview?.by_location ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `capabilities` page onto the canonical
 * `CapabilityFeed` view model so the recent rows reuse the feed panel's labels and
 * badges. `total` is the whole-scope filtered capability count, never the page size.
 */
export function capabilityDomainOverviewAsFeed(
  overview?: CapabilityDomainOverview | null,
): CapabilityFeed {
  return {
    items: overview?.capabilities ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope catalog cards plus the page's capability count. */
export function capabilityDomainOverviewStatRows(
  overview?: CapabilityDomainOverview | null,
): CapabilityStatsCard[] {
  return [
    ...capabilityStatsCards(capabilityDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.capabilities ?? []).length),
      hint: "Capabilities in this page",
    },
  ];
}

/** Zero-filled provider-health distribution, shared with the stats panel. */
export function capabilityDomainOverviewStatusRows(
  overview?: CapabilityDomainOverview | null,
): CapabilityStatsBucketRow[] {
  return capabilityStatusRows(capabilityDomainOverviewAsStats(overview));
}

/** Zero-filled runtime-location distribution, shared with the stats panel. */
export function capabilityDomainOverviewLocationRows(
  overview?: CapabilityDomainOverview | null,
): CapabilityStatsBucketRow[] {
  return capabilityLocationRows(capabilityDomainOverviewAsStats(overview));
}

/** Schema-match coverage across advertised catalog capabilities. */
export function capabilityDomainOverviewSchemaCoverage(
  overview?: CapabilityDomainOverview | null,
): CapabilityStatsCoverage {
  return capabilitySchemaCoverage(capabilityDomainOverviewAsStats(overview));
}

/** Advertised share over all known capabilities. */
export function capabilityDomainOverviewAdvertisementCoverage(
  overview?: CapabilityDomainOverview | null,
): CapabilityStatsCoverage {
  return capabilityAdvertisementCoverage(capabilityDomainOverviewAsStats(overview));
}

/** Ascending-operation-id render-ready capability page, shared with the feed panel. */
export function capabilityDomainOverviewRecentRows(
  overview?: CapabilityDomainOverview | null,
): readonly CapabilityFeedRow[] {
  return capabilityFeedRows(capabilityDomainOverviewAsFeed(overview));
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasCapabilityDomainOverviewData(
  overview?: CapabilityDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasCapabilityStatsData(capabilityDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function capabilityDomainOverviewGeneratedAtLabel(
  overview?: CapabilityDomainOverview | null,
  now: number = Date.now(),
): string {
  return capabilityStatsGeneratedAtLabel(capabilityDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope catalog counters. */
export function capabilityDomainOverviewSummary(
  overview?: CapabilityDomainOverview | null,
): string {
  const stats = capabilityDomainOverviewAsStats(overview);
  const coverage = capabilityDomainOverviewSchemaCoverage(overview);
  return `${stats.total} capabilities · ${stats.in_catalog} in catalog · ${coverage.percent}% schema match`;
}

/** Scope-aware empty-state copy for the overview. */
export function capabilityDomainOverviewEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No capabilities match the active filters. Try a different location or status, or clear them."
    : "Catalog operations and provider-advertised capabilities will appear here with whole-scope counts, breakdowns and a bounded page.";
}

/** Chip label for a capability-page size. */
export function capabilityDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
