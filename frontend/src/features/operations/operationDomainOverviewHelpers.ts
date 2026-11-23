/**
 * Display models for the authoritative operation-domain overview (C537/C539/C540
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/operations/stats` and `/operations/feed` endpoints read, so the
 * overview cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`operationStatsHelpers` and
 * `operationFeedHelpers`). Every value rendered by
 * `OperationDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / empty scope) and
 * return zero-filled, render-safe values. Only the `operations` page is bounded
 * by the request `limit`; counts and breakdowns always describe the whole
 * filtered catalog scope.
 */

import type { OperationDomainOverviewOptions } from "../../lib/operationDomainOverview";
import type { OperationDomainOverview, OperationFeed, OperationStats } from "../../lib/types";
import {
  hasOperationStatsData,
  operationProviderCoverage,
  operationStatsCards,
  operationStatsGeneratedAtLabel,
  operationTypeRows,
  type OperationProviderCoverage,
  type OperationStatsStat,
  type OperationTypeRow,
} from "./operationStatsHelpers";
import { operationFeedRows, type OperationFeedRow } from "./operationFeedHelpers";

/** Default bounded page of recent operations (mirrors `lib/operationDomainOverview`). */
export const DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT = 5;

/** Page-size chips offered above the recent-operation list (router bound 1..50). */
export const OPERATION_DOMAIN_OVERVIEW_LIMITS: readonly number[] = [5, 10, 25];

/** Streaming-mode chips; `undefined` is the unfiltered "All" chip. */
export const OPERATION_DOMAIN_OVERVIEW_STREAMING_FILTERS: readonly (boolean | undefined)[] = [
  undefined,
  true,
  false,
];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Chip label for a streaming filter (`undefined` is the unfiltered "All" chip). */
export function operationDomainOverviewStreamingChipLabel(value: boolean | undefined): string {
  if (value === undefined) return "All";
  return value ? "Streaming" : "Batch";
}

/** Hook query options from the active filters and recent page size. */
export function buildOperationDomainOverviewOptions(
  streaming: boolean | undefined,
  providerId: string | undefined,
  limit: number,
): OperationDomainOverviewOptions {
  const trimmed = providerId?.trim();
  return {
    ...(streaming !== undefined ? { streaming } : {}),
    ...(trimmed ? { provider_id: trimmed } : {}),
    limit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `OperationStats` view model so the stat, type and coverage helpers can be
 * reused unchanged (and stay consistent with the stats panel).
 */
export function operationDomainOverviewAsStats(
  overview?: OperationDomainOverview | null,
): OperationStats {
  return {
    total: nonNegativeCount(overview?.counts?.total),
    streaming: nonNegativeCount(overview?.counts?.streaming),
    with_provider: nonNegativeCount(overview?.counts?.with_provider),
    without_provider: nonNegativeCount(overview?.counts?.without_provider),
    total_settings: nonNegativeCount(overview?.counts?.total_settings),
    unique_output_types: nonNegativeCount(overview?.counts?.unique_output_types),
    by_output_type: overview?.by_output_type ?? [],
    by_input_type: overview?.by_input_type ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `operations` page onto the canonical
 * `OperationFeed` view model so the recent rows reuse the feed panel's labels
 * and badges. `total` is the whole-scope catalog count, never the page size.
 */
export function operationDomainOverviewAsFeed(
  overview?: OperationDomainOverview | null,
): OperationFeed {
  return {
    items: overview?.operations ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope catalog cards plus the number of operations in this page. */
export function operationDomainOverviewStatRows(
  overview?: OperationDomainOverview | null,
): OperationStatsStat[] {
  return [
    ...operationStatsCards(operationDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.operations ?? []).length),
      hint: "Operations in this page",
    },
  ];
}

/** Count-descending asset-type breakdown for one side of the catalog. */
export function operationDomainOverviewTypeRows(
  overview?: OperationDomainOverview | null,
  kind: "output" | "input" = "output",
): OperationTypeRow[] {
  return operationTypeRows(operationDomainOverviewAsStats(overview), kind);
}

/** Provider-bound vs unbound operations, shared with the stats panel. */
export function operationDomainOverviewProviderCoverage(
  overview?: OperationDomainOverview | null,
): OperationProviderCoverage {
  return operationProviderCoverage(operationDomainOverviewAsStats(overview));
}

/** Render-ready recent operations, shared with the feed panel. */
export function operationDomainOverviewRecentRows(
  overview?: OperationDomainOverview | null,
): readonly OperationFeedRow[] {
  return operationFeedRows(operationDomainOverviewAsFeed(overview));
}

/** False only when the snapshot is missing or has no operations/breakdowns. */
export function hasOperationDomainOverviewData(
  overview?: OperationDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasOperationStatsData(operationDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function operationDomainOverviewGeneratedAtLabel(
  overview?: OperationDomainOverview | null,
  now: number = Date.now(),
): string {
  return operationStatsGeneratedAtLabel(operationDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope catalog counters. */
export function operationDomainOverviewSummary(overview?: OperationDomainOverview | null): string {
  const stats = operationDomainOverviewAsStats(overview);
  const coverage = operationProviderCoverage(stats);
  return `${stats.total} operations · ${stats.streaming} streaming · ${coverage.coveredPercent}% bound`;
}

/** Scope-aware empty-state copy for the overview. */
export function operationDomainOverviewEmptyDescription(filtered: boolean): string {
  return filtered
    ? "No operations match these filters. Try a different streaming mode or provider, or clear them."
    : "Operations from the authoritative catalog will appear here with whole-scope counts, breakdowns and a bounded recent page.";
}

/** Chip label for a recent-page size. */
export function operationDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
