/**
 * Display models for the authoritative timeline-domain overview (C570/C571/
 * C572 follow-up). The backend builds this snapshot from the same cross-domain
 * stream `/timeline` reads and `/timeline/stats` aggregates, so this module
 * mirrors that by reusing their canonical display helpers (`timelineHelpers`
 * and `timelineStatsHelpers`). Every value rendered by
 * `TimelineDomainOverviewPanel` is derived here so JSX stays free of inline
 * derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only `recent_entries` is bounded by
 * `recent_limit`/narrowed by `kind`; counts, breakdowns and recency always
 * describe the whole `project_id`-filtered scope.
 */

import type { TimelineDomainOverviewOptions } from "../../lib/timelineDomainOverview";
import type {
  Timeline,
  TimelineDomainOverview,
  TimelineKind,
  TimelineStats,
} from "../../lib/types";
import {
  TIMELINE_KIND_FILTERS,
  timelineNavigation,
  timelineRows,
  type TimelineRow,
} from "./timelineHelpers";
import {
  hasTimelineStatsData,
  timelineKindStatRows,
  timelineProjectStatRows,
  timelineStatsCards,
  timelineStatsGeneratedAtLabel,
  timelineStatsRelativeLabel,
  type TimelineKindStatRow,
  type TimelineProjectStatRow,
  type TimelineStatsCard,
} from "./timelineStatsHelpers";

/** Default bounded page of recent entries (mirrors `lib/timelineDomainOverview`). */
export const DEFAULT_TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-entry list (router bound 1..50). */
export const TIMELINE_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Kind chips, including the "all" sentinel; shared with the timeline feed. */
export const TIMELINE_DOMAIN_OVERVIEW_KIND_FILTERS = TIMELINE_KIND_FILTERS;

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project/kind scopes and recent page size. */
export function buildTimelineDomainOverviewOptions(
  projectId: string | undefined,
  kind: TimelineKind | "all",
  recentLimit: number,
): TimelineDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind === "all" ? {} : { kind }),
    recentLimit,
  };
}

/** Label for a kind filter chip (the "all" sentinel means no kind filter). */
export function timelineDomainOverviewKindChipLabel(kind: TimelineKind | "all"): string {
  return TIMELINE_KIND_FILTERS.find((filter) => filter.value === kind)?.label ?? "All";
}

/** Chip label for a recent-page size. */
export function timelineDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}

/**
 * Project the overview's whole-scope counts and zero-filled breakdowns onto the
 * canonical `TimelineStats` view model so the stat-card and distribution helpers
 * can be reused unchanged (and stay consistent with the stats panel).
 */
export function timelineDomainOverviewAsStats(
  overview?: TimelineDomainOverview | null,
): TimelineStats {
  return {
    total_entries: nonNegativeCount(overview?.counts?.total_entries),
    total_projects: nonNegativeCount(overview?.counts?.total_projects),
    by_kind: overview?.by_kind ?? [],
    by_project: overview?.by_project ?? [],
    newest_entry_at: overview?.newest_entry_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_entries` page onto the canonical
 * `Timeline` view model so rows reuse the feed panel's labels, tones, recency
 * and deep links. `total` is the whole-scope entry count, never the page size.
 */
export function timelineDomainOverviewAsFeed(
  overview?: TimelineDomainOverview | null,
): Timeline {
  return {
    items: overview?.recent_entries ?? [],
    total: nonNegativeCount(overview?.counts?.total_entries),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope counters plus the number of entries in this page. */
export function timelineDomainOverviewStatRows(
  overview?: TimelineDomainOverview | null,
  now: number = Date.now(),
): TimelineStatsCard[] {
  return [
    ...timelineStatsCards(timelineDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_entries ?? []).length),
      hint: "Entries in this page",
    },
  ];
}

/** Zero-filled canonical seven-domain distribution, shared with the stats panel. */
export function timelineDomainOverviewKindRows(
  overview?: TimelineDomainOverview | null,
): TimelineKindStatRow[] {
  return timelineKindStatRows(timelineDomainOverviewAsStats(overview));
}

/**
 * Per-project entry activity, shared with the stats panel. Friendly names
 * resolve through `projectNames` and fall back to a short id.
 */
export function timelineDomainOverviewProjectRows(
  overview?: TimelineDomainOverview | null,
  projectNames: Readonly<Record<string, string>> = {},
): TimelineProjectStatRow[] {
  return timelineProjectStatRows(timelineDomainOverviewAsStats(overview), projectNames);
}

/** Newest-first render-ready recent entries, shared with the timeline feed. */
export function timelineDomainOverviewRecentRows(
  overview?: TimelineDomainOverview | null,
  now: number = Date.now(),
): readonly TimelineRow[] {
  return timelineRows(timelineDomainOverviewAsFeed(overview), now);
}

/** Where a recent entry opens: the existing entity route, via the UI store. */
export function timelineDomainOverviewNavigation(row: TimelineRow) {
  return timelineNavigation(row);
}

/** Compact relative recency label for the newest timeline entry. */
export function timelineDomainOverviewNewestLabel(
  overview?: TimelineDomainOverview | null,
  now: number = Date.now(),
): string {
  return timelineStatsRelativeLabel(overview?.newest_entry_at, now);
}

/** Compact relative "generated at" label for the snapshot footer. */
export function timelineDomainOverviewGeneratedAtLabel(
  overview?: TimelineDomainOverview | null,
  now: number = Date.now(),
): string {
  return timelineStatsGeneratedAtLabel(timelineDomainOverviewAsStats(overview), now);
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasTimelineDomainOverviewData(
  overview?: TimelineDomainOverview | null,
): boolean {
  if (!overview) return false;
  return (
    hasTimelineStatsData(timelineDomainOverviewAsStats(overview)) ||
    (overview.recent_entries?.length ?? 0) > 0
  );
}

/** One-line summary derived from the whole-scope counters and active kinds. */
export function timelineDomainOverviewSummary(
  overview?: TimelineDomainOverview | null,
): string {
  const stats = timelineDomainOverviewAsStats(overview);
  const activeKinds = timelineKindStatRows(stats).filter((row) => row.count > 0).length;
  return `${stats.total_entries} entries · ${stats.total_projects} projects · ${activeKinds} kinds`;
}

/** Scope-aware empty-state copy for the overview. */
export function timelineDomainOverviewEmptyDescription(
  projectScoped: boolean,
  kindScoped: boolean,
): string {
  if (projectScoped && kindScoped) {
    return "Entries of this kind in this project will appear here as work happens.";
  }
  if (projectScoped) {
    return "Timeline entries in this project will appear here as work happens.";
  }
  if (kindScoped) {
    return "Entries of this kind will appear here as work happens across the workspace.";
  }
  return "Projects, assets, jobs, conversations, messages, comments and uploads will appear here as work happens across the workspace.";
}
