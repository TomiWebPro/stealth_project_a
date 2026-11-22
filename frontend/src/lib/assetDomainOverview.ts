/**
 * Authoritative asset-domain overview derivation + query helpers (C474
 * follow-up).
 *
 * The backend (`AssetDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `AssetStatsRepository.stats` supplies the whole-scope asset/byte/version totals,
 * the zero-filled type/status breakdowns and the newest-asset recency signal,
 * while `AssetFeedRepository.feed` supplies the bounded newest-first recent
 * assets. Both read the same `ASSETS` collection the `/assets` routers write.
 *
 * `lib/assetDomainOverview` reproduces that derivation by reusing
 * `deriveAssetStats`/`deriveAssetFeed` over the same asset/project seeds, so the
 * stats, feed, calendar and overview views cannot disagree in mock mode either
 * and the parity guard can drive both transports over identical data. Only
 * `recent_assets` is bounded by `recent_limit`; counts, breakdowns and recency
 * always describe the whole filtered scope. Router-style 422 validation and an
 * unknown-project 404 (raised by the feed derivation) are mirrored by the fetch
 * layer.
 */

import { ApiError } from "../api/client";
import { deriveAssetFeed } from "./assetFeed";
import { deriveAssetStats } from "./assetStats";
import type { Asset, AssetDomainOverview, Project } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/assets/overview` endpoint. */
export interface AssetDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is checked against the project
 * seeds by the mock fetch, matching `projects.get_or_raise` on the backend.
 */
export function validateAssetDomainOverviewArgs(options: AssetDomainOverviewOptions = {}): void {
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
      message: "Asset overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the asset inventory dashboard snapshot exactly as the backend
 * repository does: whole-scope counts, zero-filled type/status breakdowns and
 * newest-asset recency come from the stats projection, while only the newest-
 * first `recent_assets` page comes from the feed projection. An empty scope
 * yields zero counts, zero-filled breakdowns, an empty recent list and a `null`
 * recency signal (never an error).
 */
export function deriveAssetDomainOverview(
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: AssetDomainOverviewOptions = {},
): AssetDomainOverview {
  const { recentLimit = DEFAULT_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveAssetStats(assets, now, { projectId: options.projectId });
  const feed = deriveAssetFeed(assets, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total: stats.total,
      total_size_bytes: stats.total_size_bytes,
      total_versions: stats.total_versions,
    },
    by_type: stats.by_type,
    by_status: stats.by_status,
    recent_assets: feed.items ?? [],
    newest_asset_at: stats.newest_asset_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/assets/overview` request. */
export function assetDomainOverviewQueryParams(
  options: AssetDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
