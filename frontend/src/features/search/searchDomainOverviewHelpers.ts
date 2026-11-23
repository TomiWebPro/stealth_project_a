/**
 * Display models for the authoritative search-domain overview (C555/C558/C559
 * follow-up). The backend combines the same stats and feed projections the
 * dedicated `/search/stats` and `/search/feed` endpoints read, so the overview
 * cannot drift from those views — this module mirrors that by reusing their
 * canonical display helpers (`searchStatsHelpers` and `searchFeedHelpers`).
 * Every value rendered by `SearchDomainOverviewPanel` is derived here so JSX
 * stays free of inline derivation and both transports render identically.
 *
 * All helpers tolerate `undefined`/`null` (query not settled / error / unknown
 * project) and return zero-filled, render-safe values. Only `recent_documents`
 * is bounded by `recent_limit`; counts, breakdowns and recency always describe
 * the whole filtered scope.
 */

import type { SearchDomainOverviewOptions } from "../../lib/searchDomainOverview";
import type { SearchDomainOverview, SearchFeed, SearchStats } from "../../lib/types";
import {
  searchFeedRows,
  type SearchFeedRow,
} from "./searchFeedHelpers";
import {
  hasSearchStatsData,
  newestDocumentLabel,
  searchKindRows,
  searchStatsCards,
  searchStatsGeneratedAtLabel,
  type SearchKindRow,
  type SearchStatsCard,
} from "./searchStatsHelpers";

/** Default bounded page of recent documents (mirrors `lib/searchDomainOverview`). */
export const DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Page-size chips offered above the recent-document list (router bound 1..50). */
export const SEARCH_DOMAIN_OVERVIEW_RECENT_LIMITS: readonly number[] = [5, 10, 25];

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options from the active project scope and recent page size. */
export function buildSearchDomainOverviewOptions(
  projectId: string | undefined,
  recentLimit: number,
): SearchDomainOverviewOptions {
  return {
    ...(projectId ? { projectId } : {}),
    recentLimit,
  };
}

/**
 * Project the overview's whole-scope documents/breakdown onto the canonical
 * `SearchStats` view model so the stat, kind and recency helpers can be reused
 * unchanged (and stay consistent with the stats panel).
 */
export function searchDomainOverviewAsStats(
  overview?: SearchDomainOverview | null,
): SearchStats {
  return {
    total_documents: nonNegativeCount(overview?.counts?.total_documents),
    by_kind: overview?.by_kind ?? [],
    newest_document_at: overview?.newest_document_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
}

/**
 * Project the overview's bounded `recent_documents` page onto the canonical
 * `SearchFeed` view model so recent rows reuse the feed panel's labels, tones
 * and deep-link rules. `total` is the whole-scope document count, never the page
 * size.
 */
export function searchDomainOverviewAsFeed(
  overview?: SearchDomainOverview | null,
): SearchFeed {
  return {
    items: overview?.recent_documents ?? [],
    total: nonNegativeCount(overview?.counts?.total_documents),
    generated_at: overview?.generated_at ?? "",
  };
}

/** Authoritative whole-scope search cards plus the number of documents in this page. */
export function searchDomainOverviewStatRows(
  overview?: SearchDomainOverview | null,
  now: number = Date.now(),
): SearchStatsCard[] {
  return [
    ...searchStatsCards(searchDomainOverviewAsStats(overview), now),
    {
      key: "recent",
      label: "Recent shown",
      value: String((overview?.recent_documents ?? []).length),
      hint: "Documents in this page",
    },
  ];
}

/** Zero-filled project/asset/conversation distribution, shared with the stats panel. */
export function searchDomainOverviewKindRows(
  overview?: SearchDomainOverview | null,
): SearchKindRow[] {
  return searchKindRows(searchDomainOverviewAsStats(overview));
}

/** Newest-first render-ready recent documents, shared with the feed panel. */
export function searchDomainOverviewRecentRows(
  overview?: SearchDomainOverview | null,
  now: number = Date.now(),
): readonly SearchFeedRow[] {
  return searchFeedRows(searchDomainOverviewAsFeed(overview), now);
}

/** False only when the snapshot is missing or carries no searchable documents. */
export function hasSearchDomainOverviewData(
  overview?: SearchDomainOverview | null,
): boolean {
  if (!overview) return false;
  return hasSearchStatsData(searchDomainOverviewAsStats(overview));
}

/** Compact relative "generated at" label for the snapshot footer. */
export function searchDomainOverviewGeneratedAtLabel(
  overview?: SearchDomainOverview | null,
  now: number = Date.now(),
): string {
  return searchStatsGeneratedAtLabel(searchDomainOverviewAsStats(overview), now);
}

/** Compact relative recency label for the newest document in scope. */
export function searchDomainOverviewNewestLabel(
  overview?: SearchDomainOverview | null,
  now: number = Date.now(),
): string {
  return newestDocumentLabel(searchDomainOverviewAsStats(overview), now);
}

/** One-line summary derived from the whole-scope document counters. */
export function searchDomainOverviewSummary(
  overview?: SearchDomainOverview | null,
): string {
  const stats = searchDomainOverviewAsStats(overview);
  const kinds = searchKindRows(stats);
  const details = kinds
    .filter((row) => row.count > 0)
    .map((row) => `${row.count} ${row.label.toLowerCase()}${row.count === 1 ? "" : "s"}`)
    .join(" · ");
  return `${stats.total_documents} indexed document${stats.total_documents === 1 ? "" : "s"}${details ? ` · ${details}` : ""}`;
}

/** Scope-aware empty-state copy for the overview. */
export function searchDomainOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Projects, assets and conversations in this project will appear here with whole-scope counts, breakdowns and the newest indexed documents."
    : "Searchable projects, assets and conversations will appear here across every project in the workspace with counts, breakdowns and the newest documents.";
}

/** Chip label for a recent-page size. */
export function searchDomainOverviewLimitChipLabel(value: number): string {
  return String(value);
}
