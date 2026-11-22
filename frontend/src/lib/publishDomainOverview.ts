/**
 * Authoritative publish-domain overview derivation + query helpers (C492
 * follow-up).
 *
 * The backend (`PublishDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `PublishStatsRepository.stats` supplies the whole-scope published-asset and
 * delivered-byte totals, the by-version/per-project breakdowns and the publish
 * recency signal, while `PublishFeedRepository.feed` supplies the bounded
 * newest-first recent publications (with joined project names). Both read the
 * same `ASSETS` publish receipts the publish service writes.
 *
 * `lib/publishDomainOverview` reproduces that derivation by reusing
 * `derivePublishStats`/`derivePublishFeed` over the same asset/project seeds, so
 * the stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_publishes` is bounded by `recent_limit`; counts, breakdowns and recency
 * always describe the whole filtered scope. An unknown `project_id` is a
 * normalized 404 (checked by the fetch layer). Router-style 422 validation is
 * mirrored by the fetch layer.
 */

import { ApiError } from "../api/client";
import { derivePublishFeed } from "./publishFeed";
import { derivePublishStats } from "./publishStats";
import type { Asset, Project, PublishDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/publishes/overview` endpoint. */
export interface PublishDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

export const DEFAULT_PUBLISH_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer, not here.
 */
export function validatePublishDomainOverviewArgs(
  options: PublishDomainOverviewOptions = {},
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
      message: "Publish overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the publish-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the by-version/per-project breakdowns and publish
 * recency come from the stats projection, while only the newest-first
 * `recent_publishes` page comes from the feed projection. An empty scope yields
 * zero counts, empty breakdowns, an empty recent list and a `null` recency
 * signal (never an error).
 */
export function derivePublishDomainOverview(
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: PublishDomainOverviewOptions = {},
): PublishDomainOverview {
  const { recentLimit = DEFAULT_PUBLISH_OVERVIEW_RECENT_LIMIT } = options;
  const stats = derivePublishStats(assets, now, { projectId: options.projectId });
  const feed = derivePublishFeed(assets, projects, now, {
    projectId: options.projectId,
    limit: recentLimit,
  });

  return {
    counts: {
      total_published: stats.total_published,
      total_bytes: stats.total_bytes,
    },
    by_version: stats.by_version,
    by_project: stats.by_project,
    recent_publishes: feed.items,
    newest_published_at: stats.newest_published_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/publishes/overview` request. */
export function publishDomainOverviewQueryParams(
  options: PublishDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
