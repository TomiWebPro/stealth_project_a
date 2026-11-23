/**
 * Display models for the authoritative extension-domain overview (C521/C523/C524
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/extensions/stats` and `/extensions/feed` endpoints read, so the
 * overview cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`extensionStatsHelpers` and
 * `extensionFeedHelpers`). Every value rendered by
 * `ExtensionDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. Both type/status filters narrow the whole
 * snapshot; only the `extensions` page is bounded by `limit`, while counts,
 * breakdowns and recency always describe the whole filtered scope.
 */

import type { ExtensionDomainOverviewOptions } from "../../lib/extensionDomainOverview";
import type {
  ExtensionDomainOverview,
  ExtensionFeed,
  ExtensionStats,
  ExtensionStatus,
  ExtensionType,
} from "../../lib/types";
import { extensionFeedRows, type ExtensionFeedRow } from "./extensionFeedHelpers";
import {
  extensionPermissionRows,
  extensionStatsCards,
  extensionStatsGeneratedAtLabel,
  extensionStatusRows,
  extensionTrustRows,
  extensionTypeRows,
  hasExtensionStatsData,
  type ExtensionPermissionStatRow,
  type ExtensionStatsStat,
  type ExtensionStatusStatRow,
  type ExtensionTrustStatRow,
  type ExtensionTypeStatRow,
} from "./extensionStatsHelpers";

/** Default bounded page of installed extensions (mirrors `lib/extensionDomainOverview`). */
export const DEFAULT_EXTENSION_DOMAIN_OVERVIEW_LIMIT = 50;

/** Page-size chips offered above the recent-extension list (router bound 1..200). */
export const EXTENSION_DOMAIN_OVERVIEW_LIMITS: readonly number[] = [10, 25, 50];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active type/status filters and extension page size. */
export function buildExtensionDomainOverviewOptions(
  type: ExtensionType | undefined,
  status: ExtensionStatus | undefined,
  limit: number,
): ExtensionDomainOverviewOptions {
  return {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    limit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `ExtensionStats` view model so the stat, type, status, permission, trust and
 * recency helpers can be reused unchanged (and stay consistent with the stats
 * panel).
 */
export function extensionDomainOverviewAsStats(
  overview?: ExtensionDomainOverview | null,
): ExtensionStats {
  const counts = overview?.counts;
  return {
    total_registered: nonNegativeCount(counts?.total_registered),
    total_installed: nonNegativeCount(counts?.total_installed),
    enabled: nonNegativeCount(counts?.enabled),
    signed: nonNegativeCount(counts?.signed),
    verified: nonNegativeCount(counts?.verified),
    total_permissions: nonNegativeCount(counts?.total_permissions),
    unique_permissions: nonNegativeCount(counts?.unique_permissions),
    total_capabilities: nonNegativeCount(counts?.total_capabilities),
    by_type: overview?.by_type ?? [],
    by_status: overview?.by_status ?? [],
    by_permission: overview?.by_permission ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `extensions` page onto the canonical
 * `ExtensionFeed` view model so the recent rows reuse the feed panel's labels
 * and tones. `total` is the whole-scope installed count, never the page size.
 */
export function extensionDomainOverviewAsFeed(
  overview?: ExtensionDomainOverview | null,
): ExtensionFeed {
  return {
    items: overview?.extensions ?? [],
    total: nonNegativeCount(overview?.counts?.total_installed),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative whole-scope fleet cards plus the number of extensions
 * actually present in this bounded page.
 */
export function extensionDomainOverviewStatRows(
  overview?: ExtensionDomainOverview | null,
): ExtensionStatsStat[] {
  return [
    ...extensionStatsCards(extensionDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.extensions ?? []).length),
      hint: "Extensions in this page",
    },
  ];
}

/** Zero-filled registry-type distribution, shared with the stats panel. */
export function extensionDomainOverviewTypeRows(
  overview?: ExtensionDomainOverview | null,
): ExtensionTypeStatRow[] {
  return extensionTypeRows(extensionDomainOverviewAsStats(overview));
}

/** Zero-filled installation-status distribution, shared with the stats panel. */
export function extensionDomainOverviewStatusRows(
  overview?: ExtensionDomainOverview | null,
): ExtensionStatusStatRow[] {
  return extensionStatusRows(extensionDomainOverviewAsStats(overview));
}

/** Busiest-first permission coverage, shared with the stats panel. */
export function extensionDomainOverviewPermissionRows(
  overview?: ExtensionDomainOverview | null,
): ExtensionPermissionStatRow[] {
  return extensionPermissionRows(extensionDomainOverviewAsStats(overview));
}

/** Signed / verified trust flags as a share of installed extensions. */
export function extensionDomainOverviewTrustRows(
  overview?: ExtensionDomainOverview | null,
): ExtensionTrustStatRow[] {
  return extensionTrustRows(extensionDomainOverviewAsStats(overview));
}

/** Newest-first render-ready extension page, shared with the feed panel. */
export function extensionDomainOverviewRecentRows(
  overview?: ExtensionDomainOverview | null,
): readonly ExtensionFeedRow[] {
  return extensionFeedRows(extensionDomainOverviewAsFeed(overview));
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasExtensionDomainOverviewData(
  overview?: ExtensionDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasExtensionStatsData(extensionDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function extensionDomainOverviewGeneratedAtLabel(
  overview?: ExtensionDomainOverview | null,
  now: number = Date.now(),
): string {
  return extensionStatsGeneratedAtLabel(extensionDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope fleet counters. */
export function extensionDomainOverviewSummary(
  overview?: ExtensionDomainOverview | null,
): string {
  const stats = extensionDomainOverviewAsStats(overview);
  return `${stats.total_registered} registered · ${stats.total_installed} installed · ${stats.enabled} enabled`;
}

/** Scope-aware empty-state copy for the overview. */
export function extensionDomainOverviewEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No extensions match the active filters. Try a different type or status, or clear them."
    : "Extensions from the authoritative registry will appear here with fleet metrics and the newest installations.";
}

/** Chip label for an extension-page size. */
export function extensionDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
