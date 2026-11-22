/**
 * Display models for the authoritative activity-domain overview (C513/C515/C516
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/activity/stats` and `/activity` endpoints read, so the activity
 * snapshot cannot drift from those views — this module mirrors that by reusing
 * their canonical display helpers (`activityStatsHelpers` and `activityHelpers`).
 * Every value rendered by `ActivityDomainOverviewPanel` is derived here so JSX
 * stays free of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_events` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/activity/overview?project_id=`); an unknown project is a normalized 404
 * resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { ActivityDomainOverviewOptions } from "../../lib/activityDomainOverview";
import type { ActivityDomainOverview, ActivityFeed, ActivityStats } from "../../lib/types";
import { activityFeedItems, type ActivityFeedItem } from "./activityHelpers";
import {
  activityKindRows,
  activityProjectRows,
  activityStatsCards,
  activityStatsGeneratedAtLabel,
  hasActivityStatsData,
  type ActivityKindRow,
  type ActivityProjectRow,
  type ActivityStatsCard,
} from "./activityStatsHelpers";

/** Default bounded page of recent events (mirrors `lib/activityDomainOverview`). */
export const DEFAULT_ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-event list. */
export const ACTIVITY_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildActivityDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): ActivityDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `ActivityStats` view model so the card, kind, project, recency and empty
 * helpers can be reused unchanged (and stay consistent with the stats panel).
 */
export function activityDomainOverviewAsStats(
  overview?: ActivityDomainOverview | null,
): ActivityStats {
  return {
    total_events: nonNegativeCount(overview?.counts?.total_events),
    total_participants: nonNegativeCount(overview?.counts?.total_participants),
    by_kind: overview?.by_kind ?? [],
    by_project: overview?.by_project ?? [],
    newest_event_at: overview?.newest_event_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_events` page onto the canonical
 * `ActivityFeed` view model so the recent rows reuse the feed panel's labels and
 * recency. `total` is the whole-scope event count, never the page size.
 */
export function activityDomainOverviewAsFeed(
  overview?: ActivityDomainOverview | null,
): ActivityFeed {
  return {
    events: overview?.recent_events ?? [],
    total: nonNegativeCount(overview?.counts?.total_events),
  };
}

/**
 * The authoritative activity cards plus the number of recent events actually
 * present in this bounded page.
 */
export function activityDomainOverviewStatRows(
  overview?: ActivityDomainOverview | null,
  now: number = Date.now(),
): ActivityStatsCard[] {
  return [
    ...activityStatsCards(activityDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_events ?? []).length),
      hint: "Events in this page",
    },
  ];
}

/** Zero-filled asset/publish/job/comment distribution, shared with the stats panel. */
export function activityDomainOverviewKindRows(
  overview?: ActivityDomainOverview | null,
): ActivityKindRow[] {
  return activityKindRows(activityDomainOverviewAsStats(overview));
}

/** Descending per-project event/participant activity, shared with the stats panel. */
export function activityDomainOverviewProjectRows(
  overview?: ActivityDomainOverview | null,
  projectNames: Readonly<Record<string, string>> = {},
): ActivityProjectRow[] {
  return activityProjectRows(activityDomainOverviewAsStats(overview), projectNames);
}

/** Newest-first render-ready recent events, shared with the feed panel. */
export function activityDomainOverviewRecentRows(
  overview?: ActivityDomainOverview | null,
  now: number = Date.now(),
): readonly ActivityFeedItem[] {
  return activityFeedItems(activityDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no event activity. */
export function hasActivityDomainOverviewData(
  overview?: ActivityDomainOverview | null,
): boolean {
  return hasActivityStatsData(activityDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function activityDomainOverviewGeneratedAtLabel(
  overview?: ActivityDomainOverview | null,
  now: number = Date.now(),
): string {
  return activityStatsGeneratedAtLabel(activityDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope event counters. */
export function activityDomainOverviewSummary(overview?: ActivityDomainOverview | null): string {
  const stats = activityDomainOverviewAsStats(overview);
  return `${stats.total_events} events · ${stats.total_participants} participants · ${stats.by_project?.length ?? 0} projects`;
}

/** Scope-aware empty-state copy for the overview. */
export function activityDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Activity recorded in this project will appear here with counts, breakdowns and the newest events."
    : "Activity from assets, publishes, jobs and comments will appear here across every project with counts, breakdowns and the newest events.";
}

/** Chip label for a recent-page size. */
export function activityDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
