/**
 * Authoritative tag-domain overview derivation + query helpers (C509
 * follow-up).
 *
 * The backend (`TagDomainOverviewRepository`) keeps no second index: it combines
 * two existing authoritative projections so the snapshot cannot drift —
 * `TagStatsRepository.stats` supplies the whole-scope tag-index totals, the
 * per-project breakdown, the most-used tag and its count, while
 * `TagFeedRepository.feed` supplies the bounded newest-first recent tags (with
 * their per-tag counts and newest-tagged-asset recency). Both read the same
 * authoritative `ASSETS` collection, so removing this router leaves no
 * collection behind.
 *
 * `lib/tagDomainOverview` reproduces that derivation by reusing
 * `deriveTagStats`/`deriveTagFeed` over the same asset/project seeds, so the
 * stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_tags` is bounded by `recent_limit`; counts, breakdowns, the most-used
 * tag and recency always describe the whole filtered scope. An unknown
 * `project_id` is a normalized 404 (thrown by the reused derivations and
 * checked by the fetch layer). Router-style 422 validation is mirrored here.
 */

import { ApiError } from "../api/client";
import { deriveTagFeed } from "./tagFeed";
import { deriveTagStats } from "./tagStats";
import type { Asset, Project, TagDomainOverview } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/tags/overview` endpoint. */
export interface TagDomainOverviewOptions {
  readonly projectId?: string;
  readonly recentLimit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface TagDomainOverviewSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `recent_limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 thrown by the reused
 * stats/feed derivations, not here.
 */
export function validateTagDomainOverviewArgs(options: TagDomainOverviewOptions = {}): void {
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
      message: "Tag overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the tag-domain dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, the per-project breakdown, most-used tag and
 * recency come from the stats/feed projections, while only the newest-first
 * `recent_tags` page comes from the feed projection (bounded by `recent_limit`).
 * An unknown project scope throws a normalized 404 through the reused
 * derivations. An empty scope yields zero counts, empty breakdowns, a `null`
 * most-used tag and `null` recency (never an error).
 */
export function deriveTagDomainOverview(
  seeds: TagDomainOverviewSeeds,
  options: TagDomainOverviewOptions = {},
): TagDomainOverview {
  const { recentLimit = DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT } = options;
  const stats = deriveTagStats(seeds, { projectId: options.projectId });
  const feed = deriveTagFeed(seeds, { projectId: options.projectId, limit: recentLimit });

  return {
    counts: {
      total_tags: stats.total_tags,
      tagged_assets: stats.tagged_assets,
      total_assignments: stats.total_assignments,
      most_used_count: stats.most_used_count,
    },
    by_project: stats.by_project,
    recent_tags: feed.items,
    most_used_tag: stats.most_used_tag,
    newest_tag_at: feed.items?.[0]?.newest_asset_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/tags/overview` request. */
export function tagDomainOverviewQueryParams(
  options: TagDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, recent_limit: options.recentLimit };
}
