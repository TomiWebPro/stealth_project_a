/**
 * Authoritative workspace search-board derivation + query helpers (C675
 * follow-up).
 *
 * The backend (`WorkspaceSearchRepository`) keeps no second index: it composes
 * every row from the canonical search feed that backs `/search/feed`, reuses the
 * zero-filled `by_kind` breakdown from `/search/stats` and reuses each row's
 * project-scoped count block from `/search/{kind}/{document_id}/overview`, so
 * the board cannot drift from any of those views. All reads are fresh on every
 * call.
 *
 * Rows follow the feed's deterministic newest-first `(updated_at, kind, id)`
 * order. An optional `project_id` narrows rows, `total` and the breakdown
 * together (and an unknown project is a shared 404, matching the feed); an
 * optional `kind` narrows rows and `total` only, while `by_kind` keeps describing
 * the whole project scope. `total` and the breakdowns are never bounded by
 * `limit` — only `documents` is a bounded page. Because every row comes from the
 * canonical feed, its overview always resolves, so no fallback counts are
 * needed. Validation happens up front with the shared 422 envelope.
 *
 * `lib/workspaceSearch` reproduces that composition from the shared mock seeds
 * — reusing the canonical search-feed, single-document-overview and search-stats
 * helpers — so mock mode stays at parity with live `/workspace/search` and the
 * parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import { SEARCH_FEED_KINDS, deriveSearchFeed } from "./searchFeed";
import { deriveSearchOverview } from "./searchOverview";
import type { SearchOverviewSeeds } from "./searchOverview";
import { deriveSearchStats } from "./searchStats";
import type { SearchResultKind, WorkspaceSearchBoard, WorkspaceSearchRow } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/workspace/search` endpoint. */
export interface WorkspaceSearchBoardOptions {
  readonly projectId?: string;
  readonly kind?: SearchResultKind;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface WorkspaceSearchBoardSeeds extends SearchOverviewSeeds {}

export const DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT = 20;
const MAX_BOARD_LIMIT = 100;
// The feed's HTTP page caps at 200, but its repository derivation has no cap;
// an effectively unlimited limit yields every document before the router's page.
const ALL_DOCUMENTS = 10**9;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and
 * bounded `limit` (ge=1, le=100) validation so mock and live fail identically
 * with the shared normalized 422 envelope. An unknown-but-valid project is not
 * handled here — it yields a normalized 404 in the fetch, matching the feed.
 */
export function validateWorkspaceSearchBoardArgs(options: WorkspaceSearchBoardOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !SEARCH_FEED_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid search result kind.",
      details: [{ field: "kind", message: "kind must be one of project, asset, conversation" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_BOARD_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Search board limit must be between 1 and 100.",
      details: [{ field: "limit", message: "limit must be between 1 and 100" }],
    });
  }
}

/**
 * Derive the board exactly as the backend repository does: build the canonical
 * search feed over the authoritative document stores (unbounded here, so `total`
 * is the whole filtered scope), count the whole project scope into the canonical
 * search-stats breakdown, then compose a bounded page where each row reuses the
 * canonical single-document overview counts. An empty scope yields a zero-filled
 * board with an empty page (never an error).
 */
export function deriveWorkspaceSearch(
  seeds: WorkspaceSearchBoardSeeds,
  options: WorkspaceSearchBoardOptions = {},
): WorkspaceSearchBoard {
  const { limit = DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT, kind } = options;
  const feedOptions = {
    ...(options.projectId !== undefined ? { projectId: options.projectId } : {}),
    ...(kind !== undefined ? { kind } : {}),
    limit: ALL_DOCUMENTS,
  };
  const feed = deriveSearchFeed(
    seeds.projects,
    seeds.assets,
    seeds.conversations,
    seeds.now,
    feedOptions,
  );
  const stats = deriveSearchStats(
    seeds.projects,
    seeds.assets,
    seeds.conversations,
    seeds.now,
    { projectId: options.projectId },
  );

  const rows: WorkspaceSearchRow[] = (feed.items ?? []).slice(0, limit).map((item) => {
    // Every row comes from the same feed the overview reads, so this always
    // resolves; row projections do not need the overview's sibling page.
    const { counts } = deriveSearchOverview(item.kind, item.id, seeds, { recentLimit: 0 });
    return {
      kind: item.kind,
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      project_id: item.project_id,
      project_name: item.project_name,
      updated_at: item.updated_at,
      counts,
    };
  });

  return {
    documents: rows,
    total: feed.total,
    by_kind: stats.by_kind,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/workspace/search` request. */
export function workspaceSearchBoardQueryParams(
  options: WorkspaceSearchBoardOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}
