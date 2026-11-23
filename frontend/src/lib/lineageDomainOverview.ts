/**
 * Authoritative lineage-domain overview derivation + query helpers (C525
 * follow-up).
 *
 * The backend (`LineageDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `LineageStatsRepository.stats` supplies the whole-scope relationship/linked-asset
 * totals, the zero-filled relationship-type/per-project breakdowns and the
 * whole-scope newest-link recency, while `LineageFeedRepository.feed` supplies the
 * bounded newest-first page of typed relationships. Both derive from the same
 * authoritative `ASSET_RELATIONSHIPS`/`ASSETS` stores, so removing this router
 * leaves no collection behind.
 *
 * `lib/lineageDomainOverview` reproduces that derivation by reusing
 * `deriveLineageStats`/`deriveLineageFeed` over the same seeds, so the stats,
 * feed and overview views cannot disagree in mock mode either and the parity
 * guard can drive both transports over identical data. Only
 * `recent_relationships` is bounded by `recent_limit`; counts, breakdowns and
 * recency always describe the whole filtered scope. Router-style 422 validation
 * is mirrored here (project id via the stats validator, `recent_limit` bounds
 * via the router's 1..50 range).
 */

import { ApiError } from "../api/client";
import { deriveLineageFeed, type LineageFeedOptions } from "./lineageFeed";
import {
  deriveLineageStats,
  type AssetRelationshipRecord,
  type LineageStatsOptions,
  validateLineageStatsArgs,
} from "./lineageStats";
import type { Asset, LineageDomainOverview, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/lineage/overview` endpoint. */
export interface LineageDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

/** How many recent relationships the page includes by default (matches the router). */
export const DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Upper bound on `recent_limit` from the router's `Query(ge=1, le=50)`. */
const MAX_RECENT_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Project-id validation is shared with
 * `/lineage/stats` so the two views cannot drift; `recent_limit` uses the
 * overview router's tighter 1..50 range. An unknown-but-valid project is a 404
 * checked by the fetch layer against the project seeds.
 */
export function validateLineageDomainOverviewArgs(
  options: LineageDomainOverviewOptions = {},
): void {
  const statsOptions: LineageStatsOptions = { projectId: options.projectId };
  validateLineageStatsArgs(statsOptions);
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the lineage-domain dashboard snapshot exactly as the backend
 * repository does: whole-scope totals, breakdowns and recency come from the
 * stats projection, while only `recent_relationships` comes from the feed
 * projection (bounded by `recentLimit`, defaulting to 5). Both are scoped to the
 * same project; an empty scope yields zero counts, zero-filled breakdowns and an
 * empty recent page (never an error).
 */
export function deriveLineageDomainOverview(
  relationships: readonly AssetRelationshipRecord[],
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: LineageDomainOverviewOptions = {},
): LineageDomainOverview {
  const stats = deriveLineageStats(relationships, assets, now, {
    projectId: options.projectId,
  });
  const feedOptions: LineageFeedOptions = {
    projectId: options.projectId,
    limit: options.recentLimit ?? DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  };
  const feed = deriveLineageFeed(relationships, assets, projects, now, feedOptions);

  return {
    counts: {
      total_relationships: stats.total_relationships,
      total_linked_assets: stats.total_linked_assets,
    },
    by_type: stats.by_type,
    by_project: stats.by_project,
    // Whole-scope breakdowns above are never bounded by the recent page.
    recent_relationships: feed.items,
    newest_relationship_at: stats.newest_relationship_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/lineage/overview` request. */
export function lineageDomainOverviewQueryParams(
  options: LineageDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
