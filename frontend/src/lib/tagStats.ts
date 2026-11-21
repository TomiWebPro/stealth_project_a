/**
 * Authoritative tag statistics derivation + query helpers (tag-stats follow-up).
 *
 * The backend (`TagStatsRepository`) derives the whole snapshot fresh from the
 * authoritative asset store on every call — the same collection `/tags` facets
 * and `/assets/feed` projects (no second index). Deleted assets are excluded and
 * a tag repeated on one asset counts once (exact, case-sensitive membership in
 * `asset.tags`), matching `/tags`, so `total_tags` always equals the `/tags`
 * index total and `total_assignments` equals the sum of its facet counts.
 * `lib/tagStats` reproduces that derivation over the same seeds so mock mode
 * stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data.
 *
 * An unknown `project_id` is a 404 `project_not_found` and a malformed one uses
 * the shared 422 envelope; an unscoped empty index yields a zero-filled snapshot
 * (never an error).
 */

import { ApiError } from "../api/client";
import type { Asset, Project, TagProjectCount, TagStats } from "./types";

/** Optional scope mirrored from the authoritative `/tags/stats` endpoint. */
export interface TagStatsOptions {
  readonly projectId?: string;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface TagStatsSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` validation so mock and live
 * fail identically with the shared normalized error envelope.
 */
export function validateTagStatsArgs(options: TagStatsOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
}

/** Python-compatible `(-count, casefold, raw)` ranking used for the most-used tag. */
function compareTagRank(a: [string, number], b: [string, number]): number {
  if (b[1] !== a[1]) return b[1] - a[1];
  const aFold = a[0].toLowerCase();
  const bFold = b[0].toLowerCase();
  if (aFold !== bFold) return aFold < bFold ? -1 : 1;
  if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
  return 0;
}

/** Python-compatible `(-assignments, str(project_id))` ordering for `by_project`. */
function compareProjectRank(a: TagProjectCount, b: TagProjectCount): number {
  if (b.assignments !== a.assignments) return b.assignments - a.assignments;
  if (a.project_id !== b.project_id) return a.project_id < b.project_id ? -1 : 1;
  return 0;
}

/**
 * Derive tag-index metrics exactly as the backend repository does: exclude
 * soft-deleted assets, optionally scope to one project, then count exact
 * (case-sensitive) tag membership at most once per asset. `tagged_assets`
 * counts live assets with >=1 tag, `total_assignments` counts distinct
 * (asset, tag) pairs, and the average is rounded to 3 decimals (0.0 when no
 * asset is tagged). `most_used_tag` uses a stable lexical tie-break (or `null`
 * for an empty index) and `by_project` is ordered by descending assignments
 * then project id. An unknown project scope throws a normalized 404 (matching
 * the other project-scoped stats transports in mock mode).
 */
export function deriveTagStats(seeds: TagStatsSeeds, options: TagStatsOptions = {}): TagStats {
  const { projectId } = options;
  if (projectId !== undefined && !seeds.projects.some((project) => project.id === projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${projectId}' was not found.`,
    });
  }

  const countsPerProject = new Map<string, Map<string, number>>();
  const taggedPerProject = new Map<string, number>();

  for (const asset of seeds.assets) {
    if ((asset.status ?? "ready") === "deleted") continue;
    if (projectId !== undefined && asset.project_id !== projectId) continue;
    // A tag repeated on one asset counts once (exact, case-sensitive match).
    const tags = new Set((asset.tags ?? []).filter((tag) => tag.length > 0));
    if (tags.size === 0) continue;
    taggedPerProject.set(asset.project_id, (taggedPerProject.get(asset.project_id) ?? 0) + 1);
    let counts = countsPerProject.get(asset.project_id);
    if (!counts) {
      counts = new Map<string, number>();
      countsPerProject.set(asset.project_id, counts);
    }
    for (const tag of tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  // Aggregate the per-project counters into workspace-wide facet counts (an
  // asset belongs to exactly one project, so no asset is counted twice).
  const facetCounts = new Map<string, number>();
  for (const counts of countsPerProject.values()) {
    for (const [tag, count] of counts) facetCounts.set(tag, (facetCounts.get(tag) ?? 0) + count);
  }

  const totalTags = facetCounts.size;
  const totalAssignments = [...facetCounts.values()].reduce((sum, count) => sum + count, 0);
  const taggedAssets = [...taggedPerProject.values()].reduce((sum, count) => sum + count, 0);
  const average = taggedAssets ? Math.round((totalAssignments / taggedAssets) * 1000) / 1000 : 0.0;

  const ranked = [...facetCounts.entries()].sort(compareTagRank);
  const mostUsedTag = ranked[0]?.[0] ?? null;
  const mostUsedCount = ranked[0]?.[1] ?? 0;

  const byProject: TagProjectCount[] = [...taggedPerProject.entries()]
    .map(([id, tagged]) => ({
      project_id: id,
      tags: countsPerProject.get(id)?.size ?? 0,
      tagged_assets: tagged,
      assignments: [...(countsPerProject.get(id)?.values() ?? [])].reduce(
        (sum, count) => sum + count,
        0,
      ),
    }))
    .sort(compareProjectRank);

  return {
    total_tags: totalTags,
    tagged_assets: taggedAssets,
    total_assignments: totalAssignments,
    average_tags_per_asset: average,
    most_used_tag: mostUsedTag,
    most_used_count: mostUsedCount,
    by_project: byProject,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/tags/stats` request. */
export function tagStatsQueryParams(
  options: TagStatsOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId };
}
