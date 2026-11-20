/**
 * Authoritative single searchable-document overview derivation + query helpers
 * (C306 follow-up).
 *
 * The backend (`SearchOverviewRepository`) derives the whole snapshot fresh from
 * the same feed derivation as `/search/feed` (which shares its document set with
 * `/search` and `/search/stats`) on every call — there is no second index. The
 * document is found by its `(kind, id)` pair, its `project_documents`/`by_kind`
 * counts describe the whole project scope and its `workspace_documents` total
 * describes the whole workspace, and a bounded newest-first `recent_documents`
 * page reuses the canonical `SearchFeedItem` wire shape. Counts are never bounded
 * by `recent_limit`; only the sibling page is.
 *
 * Soft-deleted assets are excluded exactly as the feed does, so a deleted asset
 * resolves to a 404 just like any other absent document. An absent document is a
 * 404 (`search_document_not_found`) normalized to `undefined` by the transports;
 * an unknown `kind`, malformed `id` or invalid `recent_limit` uses the shared 422
 * envelope.
 *
 * `lib/searchOverview` reproduces that derivation over the same seeds so mock
 * mode stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data.
 */

import { ApiError } from "../api/client";
import { SEARCH_FEED_KINDS, deriveSearchFeed } from "./searchFeed";
import type {
  Asset,
  Conversation,
  Project,
  SearchOverview,
  SearchResultKind,
} from "./types";

/** Optional page bound mirrored from the authoritative `/search/{kind}/{id}/overview` endpoint. */
export interface SearchOverviewOptions {
  readonly recentLimit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface SearchOverviewSeeds {
  readonly projects: readonly Project[];
  readonly assets: readonly Asset[];
  readonly conversations: readonly Conversation[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;
// The feed's HTTP page caps at 200, but its repository derivation has no cap;
// an effectively unlimited limit yields every derived document.
const ALL_DOCUMENTS = 10**9;

/**
 * Mirror the router's `kind`/`id` path validation and `recent_limit` bound (ge=1,
 * le=50) so mock and live fail identically with the shared normalized error
 * envelope. Unknown-but-valid documents are 404s checked by the fetch layer.
 */
export function validateSearchOverviewArgs(
  kind: SearchResultKind,
  id: string,
  options: SearchOverviewOptions = {},
): void {
  if (!SEARCH_FEED_KINDS.includes(kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid search result kind.",
      details: [{ field: "kind", message: "kind must be one of project, asset, conversation" }],
    });
  }
  if (!UUID_PATTERN.test(id)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid document id.",
      details: [{ field: "id", message: "id must be a valid UUID" }],
    });
  }
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Search overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive a single-document snapshot exactly as the backend repository does.
 * Reuse the canonical feed derivation (unbounded) so this view cannot drift from
 * `/search/feed`, `/search/stats` or `/search`. The document is located by its
 * `(kind, id)` pair; everything is then scoped to the matched document's project
 * (or nothing for a project-less document). Siblings already inherit the feed's
 * deterministic newest-first `(updated_at, kind, id)` order, so paging is a slice.
 * A missing document throws a `search_document_not_found` 404.
 */
export function deriveSearchOverview(
  kind: SearchResultKind,
  id: string,
  seeds: SearchOverviewSeeds,
  options: SearchOverviewOptions = {},
): SearchOverview {
  const items =
    deriveSearchFeed(
      seeds.projects,
      seeds.assets,
      seeds.conversations,
      seeds.now,
      { limit: ALL_DOCUMENTS },
    ).items ?? [];

  const match = items.find((item) => item.kind === kind && item.id === id);
  if (!match) {
    throw new ApiError({
      status: 404,
      code: "search_document_not_found",
      message: `Search document '${id}' was not found.`,
    });
  }

  const scopeId = match.project_id;
  const scoped = scopeId ? items.filter((item) => item.project_id === scopeId) : [];
  const counts: SearchOverview["counts"] = {
    project_documents: scoped.length,
    workspace_documents: items.length,
    by_kind: SEARCH_FEED_KINDS.map((candidate) => ({
      kind: candidate,
      count: scoped.filter((item) => item.kind === candidate).length,
    })),
  };

  const { recentLimit = DEFAULT_SEARCH_OVERVIEW_RECENT_LIMIT } = options;
  return {
    kind: match.kind,
    id: match.id,
    title: match.title,
    subtitle: match.subtitle,
    project_id: match.project_id,
    project_name: match.project_name,
    updated_at: match.updated_at,
    counts,
    recent_documents: scoped.slice(0, recentLimit),
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/search/{kind}/{id}/overview` request. */
export function searchOverviewQueryParams(
  options: SearchOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { recent_limit: options.recentLimit };
}
