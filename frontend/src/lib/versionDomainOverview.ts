/**
 * Authoritative version-domain overview derivation + query helpers (C496
 * follow-up).
 *
 * The backend (`VersionDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `VersionStatsRepository.stats` supplies the whole-scope version-record,
 * versioned-asset and revision totals, the by-version/per-project breakdowns and
 * the newest-version recency signal, while `VersionFeedRepository.feed` supplies
 * the bounded newest-first recent version records (with joined project/asset
 * names). Both read the same authoritative `ASSET_VERSIONS` collection, so
 * removing this router leaves no collection behind.
 *
 * `lib/versionDomainOverview` reproduces that derivation by reusing
 * `deriveVersionStats`/`deriveVersionFeed` over the same version/asset/project
 * seeds, so the stats, feed and overview views cannot disagree in mock mode
 * either and the parity guard can drive both transports over identical data.
 * Only `recent_versions` is bounded by `recent_limit`; counts, breakdowns and
 * recency always describe the whole filtered scope. Versions of soft-deleted or
 * unknown assets are excluded by both projections. An unknown `project_id` is a
 * normalized 404 (checked by the fetch layer). Router-style 422 validation is
 * mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { deriveVersionFeed } from "./versionFeed";
import type { AssetVersionFeedRecord } from "./versionFeed";
import { deriveVersionStats } from "./versionStats";
import type { Asset, Project, VersionDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/versions/overview` endpoint. */
export interface VersionDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_VERSION_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validateVersionDomainOverviewArgs(
  options: VersionDomainOverviewOptions = {},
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
      message: "Version overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the version-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the by-version/per-project breakdowns and version
 * recency come from the stats projection, while only the newest-first
 * `recent_versions` page comes from the feed projection. An empty scope yields
 * zero counts, empty breakdowns, an empty recent list and a `null` recency
 * signal (never an error).
 */
export function deriveVersionDomainOverview(
  versions: readonly AssetVersionFeedRecord[],
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: VersionDomainOverviewOptions = {},
): VersionDomainOverview {
  const { recentLimit = DEFAULT_VERSION_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveVersionStats(versions, assets, now, { projectId: options.projectId });
  const feed = deriveVersionFeed(versions, assets, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_versions: stats.total_versions,
      total_assets: stats.total_assets,
      revisions: stats.revisions,
    },
    by_version: stats.by_version,
    by_project: stats.by_project,
    recent_versions: feed.items,
    newest_version_at: stats.newest_version_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/versions/overview` request. */
export function versionDomainOverviewQueryParams(
  options: VersionDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
