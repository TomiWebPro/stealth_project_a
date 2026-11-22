/**
 * Display models for the authoritative project-domain overview (C483/C485/C486
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/projects/stats` and `/projects/feed` endpoints read, so the
 * portfolio snapshot cannot drift from those views — this module mirrors that by
 * reusing their canonical display helpers (`projectStatsHelpers` and
 * `projectFeedHelpers`). Every value rendered by `ProjectDomainOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined` (query not settled / error) and return
 * zero-filled, render-safe values. Only the `recent_projects` page is bounded by
 * `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope. The overview is scoped by organization (not project), matching
 * `/projects/overview?org_id=`; an unknown-but-valid org yields a zero-filled
 * snapshot, never an error.
 */

import type { ProjectDomainOverviewOptions } from "../../lib/projectDomainOverview";
import type { ProjectDomainOverview, ProjectFeed, ProjectStats } from "../../lib/types";
import {
  hasProjectStatsData,
  projectAverageRows,
  projectDomainRows,
  projectLifecycleRows,
  projectStatsCards,
  projectStatsGeneratedAtLabel,
  type ProjectAverageRow,
  type ProjectDomainRow,
  type ProjectLifecycleRow,
  type ProjectStatsStat,
} from "./projectStatsHelpers";
import { projectFeedRows, type ProjectFeedRow } from "./projectFeedHelpers";

/** Default bounded page of recent projects (mirrors `lib/projectDomainOverview`). */
export const DEFAULT_PROJECT_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-project list. */
export const PROJECT_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active org scope and recent page size. */
export function buildProjectDomainOverviewOptions(
  orgId: string | undefined,
  recentLimit: number,
): ProjectDomainOverviewOptions {
  return {
    ...(orgId ? { orgId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `ProjectStats` view model so the stat, lifecycle, domain and recency helpers
 * can be reused unchanged (and stay consistent with the stats panel).
 */
export function projectDomainOverviewAsStats(
  overview?: ProjectDomainOverview | null,
): ProjectStats {
  const counts = overview?.counts;
  return {
    total: nonNegativeCount(counts?.total),
    active: nonNegativeCount(counts?.active),
    archived: nonNegativeCount(counts?.archived),
    total_assets: nonNegativeCount(counts?.total_assets),
    total_conversations: nonNegativeCount(counts?.total_conversations),
    total_jobs: nonNegativeCount(counts?.total_jobs),
    average_assets_per_project: counts?.average_assets_per_project,
    average_jobs_per_project: counts?.average_jobs_per_project,
    by_lifecycle: overview?.by_lifecycle ?? [],
    newest_project_at: overview?.newest_project_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_projects` page onto the canonical
 * `ProjectFeed` view model so the recent rows reuse the feed panel's labels,
 * lifecycle tones and recency. `total` is the whole-scope project count, never
 * the page size.
 */
export function projectDomainOverviewAsFeed(
  overview?: ProjectDomainOverview | null,
): ProjectFeed {
  return {
    items: overview?.recent_projects ?? [],
    total: nonNegativeCount(overview?.counts?.total),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The four authoritative portfolio cards plus the number of recent projects
 * actually present in this bounded page.
 */
export function projectDomainOverviewStatRows(
  overview?: ProjectDomainOverview | null,
  now: number = Date.now(),
): ProjectStatsStat[] {
  return [
    ...projectStatsCards(projectDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_projects ?? []).length),
      hint: "Projects in this page",
    },
  ];
}

/** Zero-filled active/archived lifecycle distribution, shared with the stats panel. */
export function projectDomainOverviewLifecycleRows(
  overview?: ProjectDomainOverview | null,
): ProjectLifecycleRow[] {
  return projectLifecycleRows(projectDomainOverviewAsStats(overview));
}

/** Cross-domain document totals, shared with the stats panel. */
export function projectDomainOverviewDomainRows(
  overview?: ProjectDomainOverview | null,
): ProjectDomainRow[] {
  return projectDomainRows(projectDomainOverviewAsStats(overview));
}

/** Per-project averages, shared with the stats panel. */
export function projectDomainOverviewAverageRows(
  overview?: ProjectDomainOverview | null,
): ProjectAverageRow[] {
  return projectAverageRows(projectDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent projects, shared with the feed panel. */
export function projectDomainOverviewRecentRows(
  overview?: ProjectDomainOverview | null,
  now: number = Date.now(),
): readonly ProjectFeedRow[] {
  return projectFeedRows(projectDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasProjectDomainOverviewData(
  overview?: ProjectDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasProjectStatsData(projectDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function projectDomainOverviewGeneratedAtLabel(
  overview?: ProjectDomainOverview | null,
  now: number = Date.now(),
): string {
  return projectStatsGeneratedAtLabel(projectDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope portfolio counters. */
export function projectDomainOverviewSummary(overview?: ProjectDomainOverview | null): string {
  const stats = projectDomainOverviewAsStats(overview);
  return `${stats.total} projects · ${stats.active} active · ${stats.total_assets} assets`;
}

/** Scope-aware empty-state copy for the overview. */
export function projectDomainOverviewEmptyDescription(orgScoped: boolean): string {
  return orgScoped
    ? "Projects in this organization will appear here with portfolio counts and the newest additions."
    : "Projects will appear here across every organization in the workspace with portfolio counts and the newest additions.";
}

/** Chip label for a recent-page size. */
export function projectDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
