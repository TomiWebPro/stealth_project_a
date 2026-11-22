/**
 * Display models for the authoritative publish-domain overview (C492/C494/C495
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/publishes/stats` and `/publishes/feed` endpoints read, so the
 * publishing snapshot cannot drift from those views — this module mirrors that
 * by reusing their canonical display helpers (`publishStatsHelpers` and
 * `publishFeedHelpers`). Every value rendered by `PublishDomainOverviewPanel` is
 * derived here so JSX stays free of inline derivation and both transports render
 * identically.
 *
 * All helpers tolerate `undefined` (query not settled / error / unknown project)
 * and return zero-filled, render-safe values. Only the `recent_publishes` page is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. The overview is scoped by project (matching
 * `/publishes/overview?project_id=`); an unknown project is a normalized 404
 * resolved to `undefined` by the query layer, never a rendered error here.
 */

import type { PublishDomainOverviewOptions } from "../../lib/publishDomainOverview";
import type { PublishDomainOverview, PublishFeed, PublishStats } from "../../lib/types";
import {
  formatByteSize,
  hasPublishStatsData,
  publishProjectRows,
  publishStatsCards,
  publishStatsGeneratedAtLabel,
  publishVersionRows,
  type PublishStatsCard,
} from "./publishStatsHelpers";
import { publishFeedRows, type PublishFeedRow } from "./publishFeedHelpers";

/** Default bounded page of recent publications (mirrors `lib/publishDomainOverview`). */
export const DEFAULT_PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-publication list. */
export const PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

/** Normalized, render-ready row for the by-version and by-project breakdowns. */
export interface PublishDomainBreakdownRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  /** Human-readable secondary detail (e.g. delivered bytes for a project). */
  readonly detail: string;
  /** Rounded share of all published assets, 0..100. */
  readonly percent: number;
  /** Fraction for a compact inline bar, 0..1. */
  readonly fraction: number;
}

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildPublishDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): PublishDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope counts/breakdowns onto the canonical
 * `PublishStats` view model so the stat, version, project and recency helpers can
 * be reused unchanged (and stay consistent with the stats panel).
 */
export function publishDomainOverviewAsStats(
  overview?: PublishDomainOverview | null,
): PublishStats {
  return {
    total_published: nonNegativeCount(overview?.counts?.total_published),
    total_bytes: nonNegativeCount(overview?.counts?.total_bytes),
    by_version: overview?.by_version ?? [],
    by_project: overview?.by_project ?? [],
    newest_published_at: overview?.newest_published_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_publishes` page onto the canonical
 * `PublishFeed` view model so the recent rows reuse the feed panel's labels,
 * type tones and recency. `total` is the whole-scope published count, never the
 * page size.
 */
export function publishDomainOverviewAsFeed(
  overview?: PublishDomainOverview | null,
): PublishFeed {
  return {
    items: overview?.recent_publishes ?? [],
    total: nonNegativeCount(overview?.counts?.total_published),
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * The authoritative publish cards plus the number of recent publications actually
 * present in this bounded page.
 */
export function publishDomainOverviewStatRows(
  overview?: PublishDomainOverview | null,
  now: number = Date.now(),
): PublishStatsCard[] {
  return [
    ...publishStatsCards(publishDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_publishes ?? []).length),
      hint: "Publications in this page",
    },
  ];
}

/** Zero-filled publish-version distribution, shared with the stats panel. */
export function publishDomainOverviewVersionRows(
  overview?: PublishDomainOverview | null,
): PublishDomainBreakdownRow[] {
  return publishVersionRows(publishDomainOverviewAsStats(overview)).map((row) => ({
    key: `version-${row.version}`,
    label: row.label,
    count: row.count,
    detail: `${row.count} published at ${row.label}`,
    percent: row.percent,
    fraction: row.fraction,
  }));
}

/**
 * Descending per-project publish activity, shared with the stats panel. The
 * delivered-byte label is surfaced as the row's secondary detail.
 */
export function publishDomainOverviewProjectRows(
  overview?: PublishDomainOverview | null,
): PublishDomainBreakdownRow[] {
  return publishProjectRows(publishDomainOverviewAsStats(overview)).map((row) => ({
    key: row.projectId,
    label: row.label,
    count: row.published,
    detail: row.bytesLabel,
    percent: row.percent,
    fraction: row.fraction,
  }));
}

/** Newest-first render-ready recent publications, shared with the feed panel. */
export function publishDomainOverviewRecentRows(
  overview?: PublishDomainOverview | null,
  now: number = Date.now(),
): readonly PublishFeedRow[] {
  return publishFeedRows(publishDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or has no published assets. */
export function hasPublishDomainOverviewData(
  overview?: PublishDomainOverview | null,
): boolean {
  return hasPublishStatsData(publishDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function publishDomainOverviewGeneratedAtLabel(
  overview?: PublishDomainOverview | null,
  now: number = Date.now(),
): string {
  return publishStatsGeneratedAtLabel(publishDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope publish counters. */
export function publishDomainOverviewSummary(overview?: PublishDomainOverview | null): string {
  const stats = publishDomainOverviewAsStats(overview);
  return `${stats.total_published} published · ${formatByteSize(stats.total_bytes)} delivered`;
}

/** Scope-aware empty-state copy for the overview. */
export function publishDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Published deliverables for assets in this project will appear here with publish counts and the newest publications."
    : "Published deliverables will appear here across every project in the workspace with publish counts and the newest publications.";
}

/** Chip label for a recent-page size. */
export function publishDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
