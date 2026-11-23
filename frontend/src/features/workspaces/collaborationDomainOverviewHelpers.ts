/**
 * Display models for the authoritative collaboration-domain overview (C529/C531/
 * C532 follow-up). The backend combines the same stats and feed projections the
 * dedicated `/collaboration/stats` and `/collaboration/feed` endpoints read, so
 * the overview cannot drift from those views — this module mirrors that by
 * reusing their canonical display helpers (`collaborationStatsHelpers` and
 * `collaborationFeedHelpers`). Every value rendered by
 * `CollaborationDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_signals` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope.
 */

import type { CollaborationDomainOverviewOptions } from "../../lib/collaborationDomainOverview";
import type {
  CollaborationDomainOverview,
  CollaborationFeed,
  CollaborationStats,
} from "../../lib/types";
import { collaborationFeedRows, type CollaborationFeedRow } from "./collaborationFeedHelpers";
import {
  collaborationProjectRows,
  collaborationStatsCards,
  collaborationStatsGeneratedAtLabel,
  collaborationStateRows,
  hasCollaborationStatsData,
  newestSignalLabel,
  type CollaborationProjectRow,
  type CollaborationStatsCard,
  type CollaborationStateRow,
} from "./collaborationStatsHelpers";

/** Default bounded page of recent signals (mirrors `lib/collaborationDomainOverview`). */
export const DEFAULT_COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-signal list (router bound 1..50). */
export const COLLABORATION_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildCollaborationDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): CollaborationDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `CollaborationStats` view model so the state/project distribution, stat-card
 * and recency helpers can be reused unchanged (and stay consistent with the
 * stats panel).
 */
export function collaborationDomainOverviewAsStats(
  overview?: CollaborationDomainOverview | null,
): CollaborationStats {
  return {
    total_presence: nonNegativeCount(overview?.counts?.total_presence),
    total_comments: nonNegativeCount(overview?.counts?.total_comments),
    total_participants: nonNegativeCount(overview?.counts?.total_participants),
    by_state: overview?.by_state ?? [],
    by_project: overview?.by_project ?? [],
    newest_presence_at: overview?.newest_presence_at ?? null,
    newest_comment_at: overview?.newest_comment_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_signals` page onto the canonical
 * `CollaborationFeed` view model so the recent rows reuse the feed panel's
 * labels, tones and recency. `total` is the whole-scope signal count (presence +
 * comments), never the page size.
 */
export function collaborationDomainOverviewAsFeed(
  overview?: CollaborationDomainOverview | null,
): CollaborationFeed {
  return {
    items: overview?.recent_signals ?? [],
    total:
      nonNegativeCount(overview?.counts?.total_presence) +
      nonNegativeCount(overview?.counts?.total_comments),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Authoritative whole-scope counters plus the number of signals actually
 * present in this bounded page.
 */
export function collaborationDomainOverviewStatRows(
  overview?: CollaborationDomainOverview | null,
  now: number = Date.now(),
): CollaborationStatsCard[] {
  return [
    ...collaborationStatsCards(collaborationDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_signals ?? []).length),
      hint: "Signals in this page",
    },
  ];
}

/** Zero-filled online/away/offline distribution, shared with the stats panel. */
export function collaborationDomainOverviewStateRows(
  overview?: CollaborationDomainOverview | null,
): CollaborationStateRow[] {
  return collaborationStateRows(collaborationDomainOverviewAsStats(overview));
}

/** Per-project presence/comment activity, shared with the stats panel. */
export function collaborationDomainOverviewProjectRows(
  overview?: CollaborationDomainOverview | null,
  projectNames: Readonly<Record<string, string>> = {},
): CollaborationProjectRow[] {
  return collaborationProjectRows(collaborationDomainOverviewAsStats(overview), projectNames);
}

/** Newest-first render-ready recent signals, shared with the feed panel. */
export function collaborationDomainOverviewRecentRows(
  overview?: CollaborationDomainOverview | null,
  now: number = Date.now(),
): readonly CollaborationFeedRow[] {
  return collaborationFeedRows(collaborationDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasCollaborationDomainOverviewData(
  overview?: CollaborationDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasCollaborationStatsData(collaborationDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function collaborationDomainOverviewGeneratedAtLabel(
  overview?: CollaborationDomainOverview | null,
  now: number = Date.now(),
): string {
  return collaborationStatsGeneratedAtLabel(collaborationDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest presence/comment signal. */
export function collaborationDomainOverviewNewestLabel(
  overview?: CollaborationDomainOverview | null,
  now: number = Date.now(),
): string {
  return newestSignalLabel(collaborationDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope collaboration counters. */
export function collaborationDomainOverviewSummary(
  overview?: CollaborationDomainOverview | null,
): string {
  const stats = collaborationDomainOverviewAsStats(overview);
  return `${stats.total_presence} presence · ${stats.total_comments} comments · ${stats.total_participants} participants`;
}

/** Scope-aware empty-state copy for the overview. */
export function collaborationDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Presence and comments in this project will appear here as teammates interact with it."
    : "Collaboration signals will appear here as teammates interact with projects across the workspace.";
}

/** Chip label for a recent-page size. */
export function collaborationDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
