/**
 * Display models for the authoritative tag-domain overview (C509/C511/C512
 * follow-up). The backend derives one compact snapshot from the same
 * authoritative asset store `/tags/stats`, `/tags/feed` and `/tags/{tag}/overview`
 * read (no second index), and the mocks transport mirrors that derivation over
 * the shared seeds. This module bridges that snapshot onto the canonical
 * `TagStats` / `TagFeed` view models already used by `TagStatsPanel` and
 * `TagFeedPanel`, so every value rendered by `TagDomainOverviewPanel` is derived
 * here and cannot drift from those panels. Every helper tolerates `undefined`
 * (query not settled / error) and returns zero-filled, render-safe values.
 */

import type { TagDomainOverviewOptions } from "../../lib/tagDomainOverview";
import type { TagDomainOverview, TagFeed, TagStats } from "../../lib/types";
import { tagFeedRows, type TagFeedRow } from "./tagFeedHelpers";
import {
  hasTagStatsData,
  tagProjectRows,
  tagStatsGeneratedAtLabel,
  tagStatsCards,
  type TagProjectRow,
  type TagStatsStat,
} from "./tagStatsHelpers";

/** Default bounded page of recent tags shown by the panel. */
export const DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
/** Recent-tag page sizes offered as filter chips. */
export const TAG_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

/** Build the `useTagDomainOverview` options, omitting the project scope when unscoped. */
export function buildTagDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): TagDomainOverviewOptions {
  return { ...(projectId ? { projectId } : {}), recentLimit };
}

/** Bridge the whole-scope counts/breakdown onto the canonical `TagStats` view model. */
export function tagDomainOverviewAsStats(
  overview?: TagDomainOverview | null,
): TagStats {
  return {
    total_tags: nonNegativeCount(overview?.counts?.total_tags),
    tagged_assets: nonNegativeCount(overview?.counts?.tagged_assets),
    total_assignments: nonNegativeCount(overview?.counts?.total_assignments),
    most_used_count: nonNegativeCount(overview?.counts?.most_used_count),
    most_used_tag: overview?.most_used_tag ?? null,
    by_project: overview?.by_project ?? [],
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Bridge the bounded recent-tag page onto the canonical `TagFeed` view model.
 * The feed total is the whole-scope distinct-tag count (never the page length).
 */
export function tagDomainOverviewAsFeed(
  overview?: TagDomainOverview | null,
): TagFeed {
  return {
    items: overview?.recent_tags ?? [],
    total: nonNegativeCount(overview?.counts?.total_tags),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Four canonical tag stat cards plus a card for the bounded recent page. */
export function tagDomainOverviewStatRows(
  overview?: TagDomainOverview | null,
): TagStatsStat[] {
  return [
    ...tagStatsCards(tagDomainOverviewAsStats(overview)),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_tags ?? []).length),
      hint: "Tags in this page",
    },
  ];
}

/** Per-project tag activity reusing the canonical zero-filled distribution. */
export function tagDomainOverviewProjectRows(
  overview?: TagDomainOverview | null,
): TagProjectRow[] {
  return tagProjectRows(tagDomainOverviewAsStats(overview));
}

/** Recent tags mapped to render-ready rows, preserving authoritative wire order. */
export function tagDomainOverviewRecentRows(
  overview?: TagDomainOverview | null,
  now: number = Date.now(),
): readonly TagFeedRow[] {
  return tagFeedRows(tagDomainOverviewAsFeed(overview), now);
}

/** True when the snapshot carries at least one live tag or tag assignment. */
export function hasTagDomainOverviewData(
  overview?: TagDomainOverview | null,
): boolean {
  return hasTagStatsData(tagDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function tagDomainOverviewGeneratedAtLabel(
  overview?: TagDomainOverview | null,
  now: number = Date.now(),
): string {
  return tagStatsGeneratedAtLabel(tagDomainOverviewAsStats(overview), now);
}

/** One-line whole-scope summary shown in the panel header once data is present. */
export function tagDomainOverviewSummary(
  overview?: TagDomainOverview | null,
): string {
  const stats = tagDomainOverviewAsStats(overview);
  return `${stats.total_tags} tags · ${stats.tagged_assets} tagged assets · ${stats.total_assignments} assignments`;
}

/** Scope-aware empty-state copy for the overview. */
export function tagDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Tag facets created for this project will appear here with counts, breakdowns and the newest tags."
    : "Tag facets will appear here across every project in the workspace with counts, breakdowns and the newest tags.";
}

/** Label for a recent-page-size chip. */
export function tagDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
