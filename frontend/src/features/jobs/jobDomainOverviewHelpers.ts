/**
 * Display models for the authoritative job-domain overview (C479/C481/C482
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/jobs/stats` and `/jobs/feed` endpoints read, so the overview cannot
 * drift from those views — this module mirrors that by reusing their canonical
 * display helpers (`jobStatsHelpers` and `jobFeedHelpers`). Every value rendered
 * by `JobDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_jobs` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope.
 */

import type { JobDomainOverviewOptions } from "../../lib/jobDomainOverview";
import type { JobDomainOverview, JobFeed, JobStats } from "../../lib/types";
import {
  formatSuccessRate,
  hasJobStatsData,
  jobOperationRows,
  jobStatsCards,
  jobStatsGeneratedAtLabel,
  jobStatusRows,
  type JobOperationStatRow,
  type JobStatsStat,
  type JobStatusStatRow,
} from "./jobStatsHelpers";
import { jobFeedRows, type JobFeedRow } from "./jobFeedHelpers";

/** Default bounded page of recent jobs (mirrors `lib/jobDomainOverview`). */
export const DEFAULT_JOB_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-job list. */
export const JOB_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildJobDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): JobDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `JobStats` view model so the stat, status, operation and recency helpers can be
 * reused unchanged (and stay consistent with the stats panel).
 */
export function jobDomainOverviewAsStats(
  overview?: JobDomainOverview | null,
): JobStats {
  return {
    total: nonNegativeCount(overview?.counts?.total),
    in_flight: nonNegativeCount(overview?.counts?.in_flight),
    completed: nonNegativeCount(overview?.counts?.completed),
    success_rate: overview?.counts?.success_rate,
    average_duration_seconds: overview?.counts?.average_duration_seconds ?? null,
    by_status: overview?.by_status ?? [],
    by_operation: overview?.by_operation ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_jobs` page onto the canonical `JobFeed`
 * view model so the recent rows reuse the feed panel's labels, tones and
 * recency. `total` is the whole-scope live-job count, never the page size.
 */
export function jobDomainOverviewAsFeed(
  overview?: JobDomainOverview | null,
): JobFeed {
  return {
    items: overview?.recent_jobs ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The five authoritative whole-scope execution cards plus the newest-asset
 * recency and the number of recent jobs actually present in this bounded page.
 */
export function jobDomainOverviewStatRows(
  overview?: JobDomainOverview | null,
): JobStatsStat[] {
  return [
    ...jobStatsCards(jobDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_jobs ?? []).length),
      hint: "Jobs in this page",
    },
  ];
}

/** Zero-filled job-status distribution, shared with the stats panel. */
export function jobDomainOverviewStatusRows(
  overview?: JobDomainOverview | null,
): JobStatusStatRow[] {
  return jobStatusRows(jobDomainOverviewAsStats(overview));
}

/** Busiest-first per-operation totals/outcomes, shared with the stats panel. */
export function jobDomainOverviewOperationRows(
  overview?: JobDomainOverview | null,
): JobOperationStatRow[] {
  return jobOperationRows(jobDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent jobs, shared with the feed panel. */
export function jobDomainOverviewRecentRows(
  overview?: JobDomainOverview | null,
  now: number = Date.now(),
): readonly JobFeedRow[] {
  return jobFeedRows(jobDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasJobDomainOverviewData(overview?: JobDomainOverview | null): boolean {
  if (!overview) return false;
  return hasJobStatsData(jobDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function jobDomainOverviewGeneratedAtLabel(
  overview?: JobDomainOverview | null,
  now: number = Date.now(),
): string {
  return jobStatsGeneratedAtLabel(jobDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope execution counters. */
export function jobDomainOverviewSummary(overview?: JobDomainOverview | null): string {
  const stats = jobDomainOverviewAsStats(overview);
  return `${stats.total} jobs · ${stats.in_flight} in flight · ${formatSuccessRate(stats.success_rate)} success`;
}

/** Scope-aware empty-state copy for the overview. */
export function jobDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Jobs submitted in this project will appear here with execution counts and the newest additions."
    : "Jobs will appear here across every project in the workspace with execution counts and the newest additions.";
}

/** Chip label for a recent-page size. */
export function jobDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
