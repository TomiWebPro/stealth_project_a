/**
 * Display models for the authoritative orchestration-domain overview
 * (C470/C472/C473 follow-up). The backend combines the same stats and feed
 * projections the dedicated `/orchestration/stats` and `/orchestration/feed`
 * endpoints read, so the overview cannot drift from those views — this module
 * mirrors that by reusing their canonical display helpers
 * (`orchestrationStatsHelpers` and `orchestrationFeedHelpers`). Every value
 * rendered by `OrchestrationOverviewPanel` is derived here so JSX stays free of
 * inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_items` page is
 * bounded by `recent_limit` and narrowed by `kind`; counts and breakdowns always
 * describe the whole filtered scope.
 */

import type { OrchestrationOverviewOptions } from "../../lib/orchestrationOverview";
import type {
  OrchestrationFeed,
  OrchestrationFeedKind,
  OrchestrationOverview,
  OrchestrationStats,
} from "../../lib/types";
import {
  hasOrchestrationStatsData,
  newestOrchestrationSignalLabel,
  orchestrationProjectRows,
  orchestrationStageRows,
  orchestrationStatsCards,
  orchestrationStatsGeneratedAtLabel,
  type OrchestrationProjectRow,
  type OrchestrationStageRow,
  type OrchestrationStatsCard,
} from "./orchestrationStatsHelpers";
import {
  orchestrationFeedKindChipLabel,
  orchestrationFeedRows,
  type OrchestrationFeedRow,
} from "./orchestrationFeedHelpers";

/** Default bounded page of recent plans/runs (mirrors `lib/orchestrationOverview`). */
export const DEFAULT_ORCHESTRATION_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-item list. */
export const ORCHESTRATION_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Plan/run-kind chips; `undefined` is the unfiltered "All" chip. */
export const ORCHESTRATION_OVERVIEW_KIND_FILTERS: readonly (OrchestrationFeedKind | undefined)[] = [
  undefined,
  "plan",
  "run",
];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project/kind scope and recent page size. */
export function buildOrchestrationOverviewOptions(
  projectId: string | undefined,
  kind: OrchestrationFeedKind | undefined,
  recentLimit: number,
): OrchestrationOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind ? { kind } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `OrchestrationStats` view model so the stage, per-project, stat-card and
 * recency helpers can be reused unchanged (and stay consistent with the stats
 * panel).
 */
export function orchestrationOverviewAsStats(
  overview?: OrchestrationOverview | null,
): OrchestrationStats {
  return {
    total_plans: nonNegativeCount(overview?.counts?.plans),
    total_runs: nonNegativeCount(overview?.counts?.runs),
    total_steps: nonNegativeCount(overview?.counts?.steps),
    total_jobs_linked: nonNegativeCount(overview?.counts?.jobs_linked),
    by_stage: overview?.by_stage ?? [],
    by_project: overview?.by_project ?? [],
    newest_plan_at: overview?.newest_plan_at ?? null,
    newest_run_at: overview?.newest_run_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_items` page onto the canonical
 * `OrchestrationFeed` view model so the recent rows reuse the feed panel's
 * labels, tones and recency. `total` is the whole-scope plan/run count, never the
 * page size.
 */
export function orchestrationOverviewAsFeed(
  overview?: OrchestrationOverview | null,
): OrchestrationFeed {
  return {
    items: overview?.recent_items ?? [],
    total: nonNegativeCount(overview?.counts?.plans) + nonNegativeCount(overview?.counts?.runs),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The four authoritative whole-scope counters plus the number of recent plans/
 * runs actually present in this bounded page.
 */
export function orchestrationOverviewStatRows(
  overview?: OrchestrationOverview | null,
): OrchestrationStatsCard[] {
  return [
    ...orchestrationStatsCards(orchestrationOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_items ?? []).length),
      hint: "Plans/runs in this page",
    },
  ];
}

/** Zero-filled lifecycle-stage breakdown, shared with the stats panel. */
export function orchestrationOverviewStageRows(
  overview?: OrchestrationOverview | null,
): OrchestrationStageRow[] {
  return orchestrationStageRows(orchestrationOverviewAsStats(overview));
}

/** Per-project plan/run activity, shared with the stats panel. */
export function orchestrationOverviewProjectRows(
  overview?: OrchestrationOverview | null,
  projectNames: Readonly<Record<string, string>> = {},
): OrchestrationProjectRow[] {
  return orchestrationProjectRows(orchestrationOverviewAsStats(overview), projectNames);
}

/** Newest-first render-ready recent plans/runs, shared with the feed panel. */
export function orchestrationOverviewRecentRows(
  overview?: OrchestrationOverview | null,
  now: number = Date.now(),
): readonly OrchestrationFeedRow[] {
  return orchestrationFeedRows(orchestrationOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasOrchestrationOverviewData(overview?: OrchestrationOverview | null): boolean {
  if (!overview) return false;
  return hasOrchestrationStatsData(orchestrationOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function orchestrationOverviewGeneratedAtLabel(
  overview?: OrchestrationOverview | null,
  now: number = Date.now(),
): string {
  return orchestrationStatsGeneratedAtLabel(orchestrationOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest plan or run, or an empty label. */
export function orchestrationOverviewNewestSignalLabel(
  overview?: OrchestrationOverview | null,
  now: number = Date.now(),
): string {
  return newestOrchestrationSignalLabel(orchestrationOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope counters. */
export function orchestrationOverviewSummary(overview?: OrchestrationOverview | null): string {
  const stats = orchestrationOverviewAsStats(overview);
  return `${stats.total_plans} plans · ${stats.total_runs} runs · ${stats.total_steps} steps · ${stats.total_jobs_linked} jobs linked`;
}

/** Scope-aware empty-state copy for the overview. */
export function orchestrationOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Plans and execution runs in this project will appear here as the orchestrator submits work."
    : "Plans and execution runs will appear here as the orchestrator submits work across the workspace.";
}

/** Chip label for a recent-page size. */
export function orchestrationOverviewLimitChipLabel(value: number): string {
  return String(value);
}

/** Chip label for a kind filter (`undefined` is the unfiltered "All" chip). */
export function orchestrationOverviewKindChipLabel(kind: OrchestrationFeedKind | undefined): string {
  return orchestrationFeedKindChipLabel(kind);
}
