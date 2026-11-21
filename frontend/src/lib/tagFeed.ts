/**
 * Authoritative tag feed derivation + query helpers (C325 follow-up).
 *
 * The backend (`TagFeedRepository`) derives a bounded, newest-first feed of
 * distinct tags fresh from the authoritative asset store — the same collection
 * `/tags` facets, `/tags/stats` aggregates and `/tags/{tag}/overview` projects
 * (no second index). Deleted assets are excluded and a tag repeated on one
 * asset counts once (exact, case-sensitive membership in `asset.tags`), so each
 * row's `asset_count` equals that tag's `/tags` facet count. `newest_asset_at`
 * is the latest `created_at` among the live assets carrying the tag. Ordering
 * is descending `newest_asset_at` with a case-insensitive tag tie-break (and a
 * raw-tag second tie-break), so the wire shape is byte-for-byte identical
 * across both storage adapters. `total` counts every tag in scope before the
 * `limit` page.
 *
 * An optional `project_id` scopes the same derivation to one project; an
 * unknown-but-well-formed project is a 404, a malformed id or invalid `limit`
 * uses the shared 422 envelope. `lib/tagFeed` reproduces that derivation over
 * the same seeds so mock mode stays at feature parity with live mode and the
 * parity guard can drive both transports over identical data.
 */

import { ApiError } from "../api/client";
import type { Asset, Project, TagFeed, TagFeedItem } from "./types";

/** Optional scope + page bounds mirrored from the authoritative `/tags/feed` endpoint. */
export interface TagFeedOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface TagFeedSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `project_id` or a `limit`
 * outside 1..200 is rejected with a 422. An unknown-but-valid project is a 404
 * checked by {@link deriveTagFeed} against the project seeds.
 */
export function validateTagFeedArgs(options: TagFeedOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

/**
 * Python-compatible ordering: descending `newest_asset_at`, then ascending
 * case-insensitive tag, then ascending raw tag. This is equivalent to the
 * backend's two-pass stable sort (ascending `(casefold, raw)` first, then a
 * stable descending-recency pass) while staying a single deterministic compare.
 */
function compareTagFeed(a: TagFeedItem, b: TagFeedItem): number {
  const recency = b.newest_asset_at.localeCompare(a.newest_asset_at);
  if (recency !== 0) return recency;
  const aFold = a.tag.toLowerCase();
  const bFold = b.tag.toLowerCase();
  if (aFold !== bFold) return aFold < bFold ? -1 : 1;
  if (a.tag !== b.tag) return a.tag < b.tag ? -1 : 1;
  return 0;
}

/**
 * Derive the tag feed exactly as the backend repository does: exclude soft-
 * deleted assets, optionally scope to one project, de-duplicate a tag repeated
 * on one asset (exact, case-sensitive), count distinct live assets and projects
 * per tag and track the newest carrying asset's timestamp. An unknown project
 * scope throws a normalized 404 (matching the other project-scoped tag views in
 * mock mode). `total` counts the whole filtered feed before `limit` is applied;
 * an empty scope yields an empty feed (never an error).
 */
export function deriveTagFeed(seeds: TagFeedSeeds, options: TagFeedOptions = {}): TagFeed {
  const { projectId, limit = DEFAULT_LIMIT } = options;
  if (projectId !== undefined && !seeds.projects.some((project) => project.id === projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${projectId}' was not found.`,
    });
  }

  const assetCounts = new Map<string, number>();
  const projectSets = new Map<string, Set<string>>();
  const newest = new Map<string, string>();

  for (const asset of seeds.assets) {
    if ((asset.status ?? "ready") === "deleted") continue;
    if (projectId !== undefined && asset.project_id !== projectId) continue;
    // A tag repeated on one asset counts once (exact, case-sensitive match).
    const tags = new Set((asset.tags ?? []).filter((tag) => tag.length > 0));
    if (tags.size === 0) continue;
    for (const tag of tags) {
      assetCounts.set(tag, (assetCounts.get(tag) ?? 0) + 1);
      let projects = projectSets.get(tag);
      if (!projects) {
        projects = new Set<string>();
        projectSets.set(tag, projects);
      }
      projects.add(asset.project_id);
      const current = newest.get(tag);
      if (current === undefined || asset.created_at > current) newest.set(tag, asset.created_at);
    }
  }

  const items: TagFeedItem[] = [...assetCounts.entries()].map(([tag, assetCount]) => ({
    tag,
    asset_count: assetCount,
    project_count: projectSets.get(tag)?.size ?? 0,
    newest_asset_at: newest.get(tag) ?? "",
  }));
  items.sort(compareTagFeed);

  return {
    items: items.slice(0, limit),
    total: items.length,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/tags/feed` request. */
export function tagFeedQueryParams(
  options: TagFeedOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
