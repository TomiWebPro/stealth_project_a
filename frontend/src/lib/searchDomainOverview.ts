/**
 * Authoritative search-domain overview derivation + query helpers (C555
 * follow-up).
 *
 * The backend (`SearchDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `SearchStatsRepository.stats` supplies the whole-scope searchable-document
 * total, the zero-filled per-kind breakdown and the newest-document recency,
 * while `SearchFeedRepository.feed` supplies the bounded newest-first
 * `recent_documents` page. Both read the same authoritative
 * project/asset/conversation stores (soft-deleted assets excluded), so removing
 * this router leaves no collection behind.
 *
 * `lib/searchDomainOverview` reproduces that derivation by reusing
 * `deriveSearchStats`/`deriveSearchFeed` over the same seeds, so the stats, feed
 * and overview views cannot disagree in mock mode either and the parity guard
 * can drive both transports over identical data. Only `recent_documents` is
 * bounded by `recent_limit`; counts, breakdowns and recency always describe the
 * whole filtered scope. An unknown `project_id` is a normalized 404 (checked by
 * the fetch layer). Router-style 422 validation is mirrored here.
 */

import { ApiError } from "../api/client";
import { deriveSearchFeed } from "./searchFeed";
import { deriveSearchStats } from "./searchStats";
import type { Asset, Conversation, Project, SearchDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/search/overview` endpoint. */
export interface SearchDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateSearchDomainOverviewArgs(
  options: SearchDomainOverviewOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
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
 * Derive the search-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope document count, the zero-filled by-kind breakdown and the
 * newest-document recency come from the stats projection, while only the
 * newest-first `recent_documents` page comes from the feed projection. An empty
 * scope yields zero counts, empty breakdowns, an empty recent page and a `null`
 * recency signal (never an error).
 */
export function deriveSearchDomainOverview(
  projects: readonly Project[],
  assets: readonly Asset[],
  conversations: readonly Conversation[],
  now: string,
  options: SearchDomainOverviewOptions = {},
): SearchDomainOverview {
  const { recentLimit = DEFAULT_SEARCH_DOMAIN_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveSearchStats(projects, assets, conversations, now, {
    projectId: options.projectId,
  });
  const feed = deriveSearchFeed(projects, assets, conversations, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: { total_documents: stats.total_documents },
    by_kind: stats.by_kind,
    recent_documents: feed.items,
    newest_document_at: stats.newest_document_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/search/overview` request. */
export function searchDomainOverviewQueryParams(
  options: SearchDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
