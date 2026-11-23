/**
 * Display models for the authoritative event-domain overview (C534/C535/C536
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/events/stats` and `/events/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`eventStatsHelpers` and `eventFeedHelpers`). Every
 * value rendered by `EventDomainOverviewPanel` is derived here so JSX stays free
 * of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_events` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope.
 */

import type { EventDomainOverviewOptions } from "../../lib/eventDomainOverview";
import type { EventDomainOverview, EventFeed, EventStats } from "../../lib/types";
import {
  eventStatsCards,
  eventStatsGeneratedAtLabel,
  eventTypeCount,
  eventTypeRows,
  eventJobRows,
  hasEventStatsData,
  newestEventLabel,
  type EventJobRow,
  type EventStatsCard,
  type EventTypeRow,
} from "./eventStatsHelpers";
import { eventFeedRows, type EventFeedRow } from "./eventFeedHelpers";

/** Default bounded page of recent events (mirrors `lib/eventDomainOverview`). */
export const DEFAULT_EVENT_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-event list (router bound 1..50). */
export const EVENT_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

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
export function buildEventDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): EventDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `EventStats` view model so the stat, type, per-job and recency helpers can be
 * reused unchanged (and stay consistent with the stats panel).
 */
export function eventDomainOverviewAsStats(
  overview?: EventDomainOverview | null,
): EventStats {
  return {
    total_events: nonNegativeCount(overview?.counts?.total_events),
    total_jobs: nonNegativeCount(overview?.counts?.total_jobs),
    by_type: overview?.by_type ?? [],
    by_job: overview?.by_job ?? [],
    newest_event_at: overview?.newest_event_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_events` page onto the canonical
 * `EventFeed` view model so the recent rows reuse the feed panel's labels, tones
 * and recency. `total` is the whole-scope event count, never the page size.
 */
export function eventDomainOverviewAsFeed(
  overview?: EventDomainOverview | null,
): EventFeed {
  return {
    items: overview?.recent_events ?? [],
    total: nonNegativeCount(overview?.counts?.total_events),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope event cards plus the number of events in this page. */
export function eventDomainOverviewStatRows(
  overview?: EventDomainOverview | null,
  now: number = Date.now(),
): EventStatsCard[] {
  return [
    ...eventStatsCards(eventDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_events ?? []).length),
      hint: "Events in this page",
    },
  ];
}

/** Zero-filled status/progress/intermediate/result/error/log distribution. */
export function eventDomainOverviewTypeRows(
  overview?: EventDomainOverview | null,
): EventTypeRow[] {
  return eventTypeRows(eventDomainOverviewAsStats(overview));
}

/** Busiest-first per-job event activity, shared with the stats panel. */
export function eventDomainOverviewJobRows(
  overview?: EventDomainOverview | null,
  now: number = Date.now(),
): EventJobRow[] {
  return eventJobRows(eventDomainOverviewAsStats(overview), now);
}

/** Newest-first render-ready recent events, shared with the feed panel. */
export function eventDomainOverviewRecentRows(
  overview?: EventDomainOverview | null,
  now: number = Date.now(),
): readonly EventFeedRow[] {
  return eventFeedRows(eventDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no events. */
export function hasEventDomainOverviewData(
  overview?: EventDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasEventStatsData(eventDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function eventDomainOverviewGeneratedAtLabel(
  overview?: EventDomainOverview | null,
  now: number = Date.now(),
): string {
  return eventStatsGeneratedAtLabel(eventDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest event in scope. */
export function eventDomainOverviewNewestLabel(
  overview?: EventDomainOverview | null,
  now: number = Date.now(),
): string {
  return newestEventLabel(eventDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope event counters. */
export function eventDomainOverviewSummary(
  overview?: EventDomainOverview | null,
): string {
  const stats = eventDomainOverviewAsStats(overview);
  const errorPercent = percent(
    stats.total_events > 0 ? eventTypeCount(stats, "error") / stats.total_events : 0,
  );
  return `${stats.total_events} events · ${stats.total_jobs} jobs · ${errorPercent}% errors`;
}

/** Scope-aware empty-state copy for the overview. */
export function eventDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Events emitted by jobs in this project will appear here with whole-scope counts, breakdowns and the newest additions."
    : "Job events will appear here across every project in the workspace with counts, breakdowns and the newest additions.";
}

/** Chip label for a recent-page size. */
export function eventDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
