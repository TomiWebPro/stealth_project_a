/**
 * Authoritative search-document calendar derivation + query helpers (C450
 * follow-up).
 *
 * The backend (`SearchCalendarRepository`) keeps no second index: it reuses the
 * very same document projection as `GET /search/feed` with an effectively
 * unlimited limit, then buckets each document by the UTC calendar day of its
 * `updated_at`. `lib/searchCalendar` reproduces that derivation by building the
 * feed through `lib/searchFeed`, so the feed, the search-stats snapshot and this
 * daily view can never drift in mock mode either and the parity guard can drive
 * both transports over the very same seeds.
 *
 * Each day carries a zero-filled per-kind breakdown over the canonical
 * `SearchResultKind` order (reusing the `SearchKindCount` contract from
 * `/search/stats`). Only days that actually contain documents are emitted,
 * ordered newest-first by ISO date for a deterministic cross-adapter page;
 * `total` (active days), `total_documents` and `by_kind` describe the whole
 * filtered scope before the `limit` page. Optional `project_id`/`kind` scopes
 * narrow the same derivation, including the feed's unknown-project 404
 * behaviour and soft-deleted-asset exclusion.
 */

import { ApiError } from "../api/client";
import { deriveSearchFeed } from "./searchFeed";
import type { SearchFeedOptions } from "./searchFeed";
import { SEARCH_STAT_KINDS } from "./searchStats";
import type {
  Asset,
  Conversation,
  Project,
  SearchCalendar,
  SearchCalendarDay,
  SearchResultKind,
} from "./types";

export type { SearchCalendar, SearchCalendarDay };

/** Optional scope + filter + page bound mirrored from `/search/calendar`. */
export interface SearchCalendarOptions {
  readonly projectId?: string;
  readonly kind?: SearchResultKind;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived document
// (mirrors backend `_ALL_DOCUMENTS`).
const ALL_DOCUMENTS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` validation so mock and live fail identically with the shared
 * normalized error envelope. An unknown (but well-formed) project is checked
 * against the project seeds by the mock fetch, matching `projects.get_or_raise`
 * on the backend.
 */
export function validateSearchCalendarArgs(options: SearchCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !SEARCH_STAT_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid search result kind.",
      details: [{ field: "kind", message: "kind must be one of project, asset, conversation" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Search calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily search calendar exactly as the backend repository does:
 * build the newest-first document feed over the authoritative stores (unlimited
 * so the breakdowns cover every document), optionally scope it by project/kind,
 * zero-fill `by_kind` over the canonical kind order for the whole scope, group
 * documents by their own UTC `updated_at` day with a zero-filled per-day kind
 * breakdown, emit only active days ordered newest-first by ISO date, and take
 * the newest document's `updated_at` as the recency signal. `total` counts
 * distinct active days and `total_documents` the documents, both before the
 * `limit` page.
 */
export function deriveSearchCalendar(
  projects: readonly Project[],
  assets: readonly Asset[],
  conversations: readonly Conversation[],
  now: string,
  options: SearchCalendarOptions = {},
): SearchCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: SearchFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.kind ? { kind: options.kind } : {}),
    limit: ALL_DOCUMENTS,
  };
  const feed = deriveSearchFeed(projects, assets, conversations, now, feedOptions);
  const items = feed.items ?? [];

  const overallCounts = new Map<SearchResultKind, number>();
  for (const kind of SEARCH_STAT_KINDS) overallCounts.set(kind, 0);
  for (const item of items) {
    overallCounts.set(item.kind, (overallCounts.get(item.kind) ?? 0) + 1);
  }
  const byKind = SEARCH_STAT_KINDS.map((kind) => ({ kind, count: overallCounts.get(kind) ?? 0 }));

  // Group documents by the UTC day of their own update time (ISO dates sort
  // chronologically), mirroring the backend's `.date().isoformat()`.
  const grouped = new Map<string, SearchResultKind[]>();
  for (const item of items) {
    const day = item.updated_at.slice(0, 10);
    const kinds = grouped.get(day);
    if (kinds === undefined) grouped.set(day, [item.kind]);
    else kinds.push(item.kind);
  }

  const days: SearchCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, kinds]) => {
      const dayCounts = new Map<SearchResultKind, number>();
      for (const kind of SEARCH_STAT_KINDS) dayCounts.set(kind, 0);
      for (const kind of kinds) dayCounts.set(kind, (dayCounts.get(kind) ?? 0) + 1);
      return {
        date,
        count: kinds.length,
        by_kind: SEARCH_STAT_KINDS.map((kind) => ({ kind, count: dayCounts.get(kind) ?? 0 })),
      };
    });

  // The backend takes `max(items, key=(updated_at, kind, str(id)))`; reproduce
  // that exact tie-break rather than relying on the feed's kind-order sort.
  let newest: (typeof items)[number] | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.updated_at > newest.updated_at ||
      (item.updated_at === newest.updated_at &&
        (item.kind > newest.kind || (item.kind === newest.kind && item.id > newest.id)))
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_documents: feed.total,
    by_kind: byKind,
    newest_document_at: newest?.updated_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/search/calendar` request. */
export function searchCalendarQueryParams(
  options: SearchCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}
