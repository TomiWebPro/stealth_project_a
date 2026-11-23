/**
 * Display models for the authoritative retry-domain overview (C552/C554/C556
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/retries/stats` and `/retries/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`retryStatsHelpers` and `retryFeedHelpers`). Every
 * value rendered by `RetryDomainOverviewPanel` is derived here so JSX stays free
 * of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined`/`null` (query not settled / error / unknown
 * project) and return zero-filled, render-safe values. Only `recent_retries` is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope.
 */

import type { RetryDomainOverviewOptions } from "../../lib/retryDomainOverview";
import type { RetryDomainOverview, RetryFeed, RetryStats } from "../../lib/types";
import { retryFeedRows, type RetryFeedRow } from "./retryFeedHelpers";
import {
  hasRetryStatsData,
  newestRetryLabel,
  retryProjectRows,
  retryStatsCards,
  retryStatsGeneratedAtLabel,
  retryStatusRows,
  type RetryProjectRow,
  type RetryStatsCard,
  type RetryStatusRow,
} from "./retryStatsHelpers";

/** Default bounded page of recent retried jobs (mirrors `lib/retryDomainOverview`). */
export const DEFAULT_RETRY_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-retry list (router bound 1..50). */
export const RETRY_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Rounded 0..100 share of a 0..1 fraction, clamped for defensive rendering. */
function percent(fraction: number): number {
  if (!Number.isFinite(fraction)) return 0;
  return Math.round(Math.min(1, Math.max(0, fraction)) * 100);
}

/** Hook query options from the active project scope and recent page size. */
export function buildRetryDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): RetryDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `RetryStats` view model so the stat, status, per-project and recency helpers
 * can be reused unchanged (and stay consistent with the stats panel).
 */
export function retryDomainOverviewAsStats(
  overview?: RetryDomainOverview | null,
): RetryStats {
  return {
    total_retries: nonNegativeCount(overview?.counts?.total_retries),
    total_jobs: nonNegativeCount(overview?.counts?.total_jobs),
    by_status: overview?.by_status ?? [],
    by_project: overview?.by_project ?? [],
    newest_retry_at: overview?.newest_retry_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_retries` page onto the canonical
 * `RetryFeed` view model so the recent rows reuse the feed panel's labels,
 * tones and recency. `total` is the whole-scope retry count, never the page size.
 */
export function retryDomainOverviewAsFeed(
  overview?: RetryDomainOverview | null,
): RetryFeed {
  return {
    items: overview?.recent_retries ?? [],
    total: nonNegativeCount(overview?.counts?.total_retries),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope retry cards plus the number of retries in this page. */
export function retryDomainOverviewStatRows(
  overview?: RetryDomainOverview | null,
  now: number = Date.now(),
): RetryStatsCard[] {
  return [
    ...retryStatsCards(retryDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_retries ?? []).length),
      hint: "Retries in this page",
    },
  ];
}

/** Zero-filled queued/running/succeeded/failed/canceled retried-job distribution. */
export function retryDomainOverviewStatusRows(
  overview?: RetryDomainOverview | null,
): RetryStatusRow[] {
  return retryStatusRows(retryDomainOverviewAsStats(overview));
}

/** Busiest-first per-project retry activity, shared with the stats panel. */
export function retryDomainOverviewProjectRows(
  overview?: RetryDomainOverview | null,
): RetryProjectRow[] {
  return retryProjectRows(retryDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent retried jobs, shared with the feed panel. */
export function retryDomainOverviewRecentRows(
  overview?: RetryDomainOverview | null,
  now: number = Date.now(),
): readonly RetryFeedRow[] {
  return retryFeedRows(retryDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or carries no accepted retries. */
export function hasRetryDomainOverviewData(
  overview?: RetryDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasRetryStatsData(retryDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function retryDomainOverviewGeneratedAtLabel(
  overview?: RetryDomainOverview | null,
  now: number = Date.now(),
): string {
  return retryStatsGeneratedAtLabel(retryDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest retry in scope. */
export function retryDomainOverviewNewestLabel(
  overview?: RetryDomainOverview | null,
  now: number = Date.now(),
): string {
  return newestRetryLabel(retryDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope retry counters. */
export function retryDomainOverviewSummary(
  overview?: RetryDomainOverview | null,
): string {
  const stats = retryDomainOverviewAsStats(overview);
  const failed = (stats.by_status ?? []).find((bucket) => bucket.status === "failed");
  const failedPercent = percent(stats.total_jobs > 0 ? (failed?.jobs ?? 0) / stats.total_jobs : 0);
  return `${stats.total_retries} retries · ${stats.total_jobs} retried jobs · ${failedPercent}% failed now`;
}

/** Scope-aware empty-state copy for the overview. */
export function retryDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Retries of jobs in this project will appear here with whole-scope counts, breakdowns and the newest additions."
    : "Job retries will appear here across every project in the workspace with counts, breakdowns and the newest additions.";
}

/** Chip label for a recent-page size. */
export function retryDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
