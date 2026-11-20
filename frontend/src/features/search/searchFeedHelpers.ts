/**
 * Display models for the authoritative search-index feed (C302/C304/C305
 * follow-up). The backend derives a newest-first, workspace-wide feed fresh
 * from the same authoritative project/asset/conversation stores `/search` ranks
 * and `/search/stats` aggregates — the mocks transport mirrors that derivation.
 * This module only turns the canonical `SearchFeed` payload into render-ready
 * rows so the panel JSX stays free of inline derivation and both transports
 * render identically. Every helper tolerates `undefined` (query not settled or
 * failed) and returns render-safe values.
 *
 * Kind labels/tones and navigation targets are derived here (reusing the
 * canonical search-stats label helper) so the feed cannot drift from the other
 * search views or from the quick finder's deep-link rules.
 */

import type { SearchFeed, SearchFeedItem, SearchResultKind } from "../../lib/types";
import type { RouteId, RouteLocation } from "../../navigation/routes";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { searchKindLabel } from "./searchStatsHelpers";

/** Render-ready row for one searchable document in the feed. */
export interface SearchFeedRow {
  /** Stable React key (`kind:id`), unique even if two kinds share an entity id. */
  readonly key: string;
  readonly entityId: string;
  readonly kind: SearchResultKind;
  readonly kindLabel: string;
  readonly kindTone: BadgeTone;
  readonly title: string;
  readonly subtitle: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly updatedAt: string;
  readonly relativeTime: string;
}

/** Kind filter chips offered above the feed (`all` means no kind filter). */
export const SEARCH_FEED_KIND_FILTERS: readonly {
  readonly value: SearchResultKind | "all";
  readonly label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "project", label: "Projects" },
  { value: "asset", label: "Assets" },
  { value: "conversation", label: "Conversations" },
];

/** Page-size chips offered above the feed. */
export const SEARCH_FEED_LIMITS: readonly number[] = [10, 25, 50];

const UNKNOWN_PROJECT = "Unknown project";
const NO_SUBTITLE = "—";

const KIND_TONE: Readonly<Record<SearchResultKind, BadgeTone>> = {
  project: "info",
  asset: "accent",
  conversation: "success",
};

/** Hook query options derived from the active scope, kind filter and page size. */
export interface SearchFeedQueryOptions {
  readonly projectId?: string;
  readonly kind?: SearchResultKind;
  readonly limit?: number;
}

/** Build the `useSearchFeed` options, omitting the kind filter for `all`. */
export function buildSearchFeedOptions(
  projectId: string | undefined,
  kind: SearchResultKind | "all",
  limit: number,
): SearchFeedQueryOptions {
  return {
    ...(projectId ? { projectId } : {}),
    ...(kind === "all" ? {} : { kind }),
    limit,
  };
}

/** Human label for a canonical search document kind (delegates to the stats view). */
export function searchFeedKindLabel(kind: SearchResultKind): string {
  return searchKindLabel(kind);
}

/** Map a canonical feed payload to render-ready rows, preserving wire order. */
export function searchFeedRows(
  feed: SearchFeed | undefined,
  now: number = Date.now(),
): readonly SearchFeedRow[] {
  const items: readonly SearchFeedItem[] = feed?.items ?? [];
  return items.map((item) => ({
    key: `${item.kind}:${item.id}`,
    entityId: item.id,
    kind: item.kind,
    kindLabel: searchFeedKindLabel(item.kind),
    kindTone: KIND_TONE[item.kind] ?? "neutral",
    title: item.title,
    subtitle: item.subtitle?.trim() || NO_SUBTITLE,
    projectId: item.project_id ?? "",
    projectName: item.project_name?.trim() || UNKNOWN_PROJECT,
    updatedAt: item.updated_at,
    relativeTime: formatRelative(item.updated_at, now),
  }));
}

/** Header description derived from visible rows and the untruncated total. */
export function searchFeedSummary(rows: readonly SearchFeedRow[], total?: number): string {
  if (rows.length === 0) return "No documents";
  const count = total ?? rows.length;
  return `${count} indexed document${count === 1 ? "" : "s"} · latest: ${rows[0]?.title ?? "—"}`;
}

/** Compact relative "generated at" label for the feed footer. */
export function searchFeedGeneratedAtLabel(
  feed: SearchFeed | undefined,
  now: number = Date.now(),
): string {
  if (!feed?.generated_at) return "";
  return formatRelative(feed.generated_at, now);
}

/** Scope-aware empty-state copy for the feed. */
export function searchFeedEmptyDescription(
  projectScoped: boolean,
  kind: SearchResultKind | "all",
): string {
  const subject =
    kind === "all" ? "projects, assets and conversations" : `${searchFeedKindLabel(kind)} documents`;
  return projectScoped
    ? `No ${subject} in this project will appear here until they are indexed.`
    : `No ${subject} will appear here until they are indexed.`;
}

/** Where choosing a row takes the user (deep link via the UI store). */
export interface SearchFeedNavigation {
  readonly route: RouteId;
  readonly params?: Omit<RouteLocation, "route">;
  /** Assets scope the browser to the owning project before opening detail. */
  readonly assetsProjectId?: string;
}

/** Maps a document row to the route + deep-link params that open it. */
export function searchFeedNavigation(row: SearchFeedRow): SearchFeedNavigation {
  switch (row.kind) {
    case "project":
      return { route: "projects", params: { projectId: row.entityId } };
    case "asset":
      return {
        route: "assets",
        params: { assetId: row.entityId },
        assetsProjectId: row.projectId || undefined,
      };
    case "conversation":
      return { route: "chat", params: { conversationId: row.entityId } };
  }
}
