/**
 * Display models for the authoritative production-pipeline domain overview
 * (C466/C468/C469 follow-up). The backend combines the same stats and feed
 * projections the dedicated `/pipelines/stats` and `/pipelines/feed` endpoints
 * read, so the overview cannot drift from those views — this module mirrors that
 * by reusing their canonical display helpers (`pipelineStatsHelpers` and
 * `pipelineFeedHelpers`). Every value rendered by `PipelineOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_chains` page is
 * bounded by `recent_limit`; counts and breakdowns always describe the whole
 * filtered scope.
 */

import type { PipelineOverviewOptions } from "../../lib/pipelineOverview";
import type { PipelineFeed, PipelineOverview, PipelineStats } from "../../lib/types";
import {
  hasPipelineStatsData,
  pipelineKindRows,
  pipelineProjectRows,
  pipelineStatsCards,
  pipelineStatsGeneratedAtLabel,
  pipelineStatsRelativeLabel,
  type PipelineKindRow,
  type PipelineProjectRow,
  type PipelineStat,
} from "./pipelineStatsHelpers";
import { pipelineFeedRows, type PipelineFeedRow } from "./pipelineFeedHelpers";

/** Default bounded page of recent chains (mirrors `lib/pipelineOverview`). */
export const DEFAULT_PIPELINE_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-chain list. */
export const PIPELINE_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildPipelineOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): PipelineOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `PipelineStats` view model so the per-kind, per-project, stat-card and recency
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function pipelineOverviewAsStats(overview?: PipelineOverview | null): PipelineStats {
  return {
    total_chains: nonNegativeCount(overview?.counts?.chains),
    total_jobs: nonNegativeCount(overview?.counts?.jobs),
    total_assets: nonNegativeCount(overview?.counts?.assets),
    by_kind: overview?.by_kind ?? [],
    by_project: overview?.by_project ?? [],
    newest_chain_at: overview?.newest_chain_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_chains` page onto the canonical
 * `PipelineFeed` view model so the recent rows reuse the feed panel's labels,
 * tones and recency. `total` is the whole-scope chain count, never the page size.
 */
export function pipelineOverviewAsFeed(overview?: PipelineOverview | null): PipelineFeed {
  return {
    items: overview?.recent_chains ?? [],
    total: nonNegativeCount(overview?.counts?.chains),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Four headline cards: the three authoritative whole-scope counters plus the
 * number of recent chains actually present in this bounded page.
 */
export function pipelineOverviewStatRows(overview?: PipelineOverview | null): PipelineStat[] {
  return [
    ...pipelineStatsCards(pipelineOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_chains ?? []).length),
      hint: "Chains in this page",
    },
  ];
}

/** Zero-filled training/shot/splat kind breakdown, shared with the stats panel. */
export function pipelineOverviewKindRows(overview?: PipelineOverview | null): PipelineKindRow[] {
  return pipelineKindRows(pipelineOverviewAsStats(overview));
}

/** Per-project chain counts, shared with the stats panel. */
export function pipelineOverviewProjectRows(
  overview?: PipelineOverview | null,
  limit: number = 5,
): PipelineProjectRow[] {
  return pipelineProjectRows(pipelineOverviewAsStats(overview), limit);
}

/** Newest-first render-ready recent chains, shared with the feed panel. */
export function pipelineOverviewRecentRows(
  overview?: PipelineOverview | null,
  now: number = Date.now(),
): readonly PipelineFeedRow[] {
  return pipelineFeedRows(pipelineOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasPipelineOverviewData(overview?: PipelineOverview | null): boolean {
  if (!overview) return false;
  return hasPipelineStatsData(pipelineOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function pipelineOverviewGeneratedAtLabel(
  overview?: PipelineOverview | null,
  now: number = Date.now(),
): string {
  return pipelineStatsGeneratedAtLabel(pipelineOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest chain, or an empty label. */
export function pipelineOverviewNewestChainLabel(
  overview?: PipelineOverview | null,
  now: number = Date.now(),
): string {
  return pipelineStatsRelativeLabel(overview?.newest_chain_at, now);
}

/** One-line summary derived from the whole-scope counters. */
export function pipelineOverviewSummary(overview?: PipelineOverview | null): string {
  const stats = pipelineOverviewAsStats(overview);
  return `${stats.total_chains} chains · ${stats.total_jobs} jobs · ${stats.total_assets} assets`;
}

/** Scope-aware empty-state copy for the overview. */
export function pipelineOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Training, shot and splat chains in this project will appear here as they are created."
    : "Training, shot and splat chains will appear here as they are created across the workspace.";
}

/** Chip label for a recent-page size. */
export function pipelineOverviewLimitChipLabel(value: number): string {
  return String(value);
}
