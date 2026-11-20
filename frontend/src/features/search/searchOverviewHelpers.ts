/**
 * Display models for the authoritative single searchable-document overview
 * (C306/C308/C309 follow-up). Every value rendered by `SearchOverviewPanel` is
 * derived here from the raw `SearchOverview` snapshot so loading/error/missing/
 * empty/populated states stay consistent across mock and live transports and the
 * JSX stays free of inline derivation.
 *
 * All helpers tolerate `undefined` (query not settled / error / absent document)
 * and return zero-filled, render-safe values. The picker mirrors the newest-first
 * order of the authoritative `useSearchFeed` feed, the document/type labels and
 * deep-link rules reuse the canonical search-feed helpers, and the kind
 * distribution reuses the search-stats projection so this view cannot drift from
 * the workspace feed/stats screens.
 */

import type { SearchOverviewOptions } from "../../lib/searchOverview";
import type {
  SearchFeed,
  SearchFeedItem,
  SearchOverview,
  SearchResultKind,
  SearchStats,
} from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import {
  SEARCH_FEED_LIMITS,
  searchFeedNavigation,
  searchFeedRows,
  type SearchFeedNavigation,
  type SearchFeedRow,
} from "./searchFeedHelpers";
import { searchKindLabel, searchKindRows, type SearchKindRow } from "./searchStatsHelpers";

/** Sibling page-size chips (mirrors the feed sizes; counts are never bounded). */
export const SEARCH_OVERVIEW_LIMITS: readonly number[] = SEARCH_FEED_LIMITS;

/** Default sibling page bound (first offered page size). */
export const DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT = 10;

/** Maximum feed rows used to build the picker (mirrors the feed's default page). */
export const SEARCH_OVERVIEW_PICKER_LIMIT = 50;

const UNKNOWN_PROJECT = "Unknown project";
const NO_SUBTITLE = "—";

const KIND_TONE: Readonly<Record<SearchResultKind, BadgeTone>> = {
  project: "info",
  asset: "accent",
  conversation: "success",
};

function nonNegativeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : 0;
}

/** Hook query options for the bounded sibling page. */
export function buildSearchOverviewOptions(
  recentLimit: number = DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT,
): SearchOverviewOptions {
  return { recentLimit };
}

/** Hook query options for the authoritative document picker feed. */
export function buildSearchPickerOptions(projectId?: string) {
  return {
    limit: SEARCH_OVERVIEW_PICKER_LIMIT,
    ...(projectId ? { projectId } : {}),
  };
}

/** Short relative label for a timestamp, or "" when absent. */
export function searchOverviewRelativeLabel(
  value?: string | null,
  now: number = Date.now(),
): string {
  if (!value) return "";
  return formatRelative(value, now);
}

/** Relative label for when the snapshot was generated (footer), or "". */
export function searchOverviewGeneratedAtLabel(
  overview?: SearchOverview | null,
  now: number = Date.now(),
): string {
  return searchOverviewRelativeLabel(overview?.generated_at, now);
}

/** Human label for a canonical search document kind (delegates to the stats view). */
export function searchOverviewKindLabel(kind?: SearchResultKind | null): string {
  return kind ? searchKindLabel(kind) : "Document";
}

/** Badge tone for a canonical document kind (matches the feed/stats views). */
export function searchOverviewKindTone(kind?: SearchResultKind | null): BadgeTone {
  return kind ? (KIND_TONE[kind] ?? "neutral") : "neutral";
}

/** Project-scoped document total for the selected document, zero-filled. */
export function searchOverviewProjectDocuments(overview?: SearchOverview | null): number {
  return nonNegativeCount(overview?.counts?.project_documents);
}

/** Whole-workspace document total (never bounded by the sibling page), zero-filled. */
export function searchOverviewWorkspaceDocuments(overview?: SearchOverview | null): number {
  return nonNegativeCount(overview?.counts?.workspace_documents);
}

/** Header identity for the selected document. */
export interface SearchOverviewIdentity {
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly title: string;
  readonly subtitle: string;
  readonly projectLabel: string;
  readonly relativeTime: string;
}

export function searchOverviewIdentity(
  overview?: SearchOverview | null,
  now: number = Date.now(),
): SearchOverviewIdentity {
  return {
    kindLabel: searchOverviewKindLabel(overview?.kind),
    kindTone: searchOverviewKindTone(overview?.kind),
    title: overview?.title || "—",
    subtitle: overview?.subtitle?.trim() || NO_SUBTITLE,
    projectLabel: overview?.project_name?.trim() || UNKNOWN_PROJECT,
    relativeTime: searchOverviewRelativeLabel(overview?.updated_at, now),
  };
}

export interface SearchOverviewStat {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}

/** The four headline counters, in a stable display order. */
export function searchOverviewStatRows(overview?: SearchOverview | null): SearchOverviewStat[] {
  const indexedKinds = searchOverviewKindRows(overview).filter((row) => row.count > 0).length;
  return [
    {
      key: "project-documents",
      label: "Project documents",
      value: String(searchOverviewProjectDocuments(overview)),
      hint: "In this document's project",
    },
    {
      key: "workspace-documents",
      label: "Workspace documents",
      value: String(searchOverviewWorkspaceDocuments(overview)),
      hint: "Across every project",
    },
    {
      key: "page",
      label: "Siblings shown",
      value: String(overview?.recent_documents?.length ?? 0),
      hint: "Bounded newest-first page",
    },
    {
      key: "kinds",
      label: "Kinds indexed",
      value: String(indexedKinds),
      hint: "Of project, asset, conversation",
    },
  ];
}

/**
 * Zero-filled project/asset/conversation distribution for the selected
 * document's project. Delegates to the canonical `searchKindRows` projection
 * (labels, tones, order and share bars) so this view cannot drift from
 * `/search/stats`.
 */
export function searchOverviewKindRows(overview?: SearchOverview | null): SearchKindRow[] {
  const stats: SearchStats = {
    total_documents: searchOverviewProjectDocuments(overview),
    by_kind: overview?.counts?.by_kind ?? [],
    newest_document_at: overview?.updated_at ?? null,
    generated_at: overview?.generated_at ?? "",
  };
  return searchKindRows(stats);
}

/** A feed-shaped view of the bounded sibling page (reuses feed row derivation). */
function siblingFeed(overview: SearchOverview | null): SearchFeed {
  const items: SearchFeedItem[] = [...(overview?.recent_documents ?? [])];
  return {
    items,
    total: items.length,
    generated_at: overview?.generated_at ?? "",
  };
}

/** Render-ready row for the selected document itself (for the Open button). */
export function searchOverviewSelectedRow(
  overview?: SearchOverview | null,
  now: number = Date.now(),
): SearchFeedRow | undefined {
  if (!overview) return undefined;
  const document: SearchFeedItem = {
    kind: overview.kind,
    id: overview.id,
    title: overview.title,
    subtitle: overview.subtitle ?? null,
    project_id: overview.project_id ?? null,
    project_name: overview.project_name ?? null,
    updated_at: overview.updated_at,
  };
  return searchFeedRows({ items: [document], total: 1, generated_at: overview.generated_at }, now)[0];
}

/** Deep-link target for the selected document (reuses the feed navigation rules). */
export function searchOverviewNavigation(
  overview?: SearchOverview | null,
  now: number = Date.now(),
): SearchFeedNavigation | undefined {
  const row = searchOverviewSelectedRow(overview, now);
  return row ? searchFeedNavigation(row) : undefined;
}

/** Newest-first same-project sibling documents projected into render-safe rows. */
export interface SearchOverviewSibling extends SearchFeedRow {
  /** True for the document currently selected in the picker. */
  readonly isCurrent: boolean;
}

export function searchOverviewRecentDocuments(
  overview?: SearchOverview | null,
  now: number = Date.now(),
): SearchOverviewSibling[] {
  if (!overview) return [];
  return searchFeedRows(siblingFeed(overview), now).map((row) => ({
    ...row,
    isCurrent: row.kind === overview.kind && row.entityId === overview.id,
  }));
}

/** False only when the snapshot is missing or entirely zero-filled/empty. */
export function hasSearchOverviewData(overview?: SearchOverview | null): boolean {
  if (!overview) return false;
  return (
    searchOverviewProjectDocuments(overview) > 0 ||
    searchOverviewWorkspaceDocuments(overview) > 0 ||
    (overview.recent_documents?.length ?? 0) > 0
  );
}

/** One-line summary for the panel header/footer. */
export function searchOverviewSummaryLabel(overview?: SearchOverview | null): string {
  if (!overview) return "";
  return `${searchOverviewProjectDocuments(overview)} project documents · ${searchOverviewWorkspaceDocuments(overview)} in workspace`;
}

/** Scope-aware empty-state copy for the document picker. */
export function searchOverviewEmptyDescription(projectScoped: boolean): string {
  return projectScoped
    ? "Projects, assets and conversations in this project will appear here once indexed."
    : "Projects, assets and conversations will appear here as the studio works.";
}

/**
 * Picker options derived from the authoritative search feed. Each option's value
 * is the `kind:id` pair (ids are not unique across kinds), and the label previews
 * the kind, title and recency.
 */
export interface SearchOverviewPickerOption {
  readonly value: string;
  readonly label: string;
  readonly kind: SearchResultKind;
  readonly id: string;
}

export function searchOverviewPickerOptions(
  feed: SearchFeed | undefined,
  now: number = Date.now(),
): SearchOverviewPickerOption[] {
  return (feed?.items ?? []).map((item: SearchFeedItem) => ({
    value: `${item.kind}:${item.id}`,
    label: `${searchOverviewKindLabel(item.kind)} · ${item.title} · ${searchOverviewRelativeLabel(item.updated_at, now)}`,
    kind: item.kind,
    id: item.id,
  }));
}

/** Resolve the active picker option, falling back to the first available row. */
export function searchOverviewActiveOption(
  options: readonly SearchOverviewPickerOption[],
  selectedValue: string,
): SearchOverviewPickerOption | undefined {
  return options.find((option) => option.value === selectedValue) ?? options[0];
}
