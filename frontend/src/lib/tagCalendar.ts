/**
 * Authoritative tag calendar derivation + query helpers (C573 follow-up).
 *
 * The backend (`TagCalendarRepository`) keeps no second index: it reuses the
 * very same distinct-tag derivation as `/tags/feed` (with an effectively
 * unlimited page) and buckets each tag by the UTC day of its newest live-asset
 * application, attributing that application to one project with a stable
 * `(created_at, asset_id)` tie-break. `lib/tagCalendar` reproduces that
 * derivation by building the feed through `lib/tagFeed`, so the tag index,
 * stats, feed and this daily view can never drift in mock mode either and the
 * parity guard can drive both transports over the same seeds.
 */

import { ApiError } from "../api/client";
import { deriveTagFeed } from "./tagFeed";
import type {
  Asset,
  Project,
  TagCalendar,
  TagCalendarDay,
  TagCalendarProjectCount,
  TagFeedItem,
} from "./types";

/** Optional filter/page bounds mirrored from the authoritative `/tags/calendar` endpoint. */
export interface TagCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface TagCalendarSeeds {
  readonly assets: readonly Asset[];
  readonly projects: readonly Project[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The feed caps its HTTP page at 200; the calendar asks for every distinct tag. */
const ALL_TAGS = 1_000_000_000;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the feed derivation and raises a normalized 404.
 */
export function validateTagCalendarArgs(options: TagCalendarOptions = {}): void {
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
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Tag calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/** Deterministic per-project ordering: descending tag count, then ascending id. */
function compareProjectCounts(a: TagCalendarProjectCount, b: TagCalendarProjectCount): number {
  if (a.tags !== b.tags) return b.tags - a.tags;
  return a.project_id < b.project_id ? -1 : a.project_id > b.project_id ? 1 : 0;
}

/**
 * Derive the daily tag calendar exactly as the backend repository does: build
 * the full newest-first distinct-tag feed over the authoritative stores, group
 * tags by the UTC day of their newest application, attribute each tag to one
 * project via the same `(created_at, asset_id)` tie-break as the backend, emit
 * only active days ordered newest-first by ISO date, and take the newest tag by
 * `(newest_asset_at, tag)`. `total` counts active days and `total_tags` the
 * distinct tags, both before the `limit` page; counts/recency are never bounded.
 */
export function deriveTagCalendar(
  seeds: TagCalendarSeeds,
  options: TagCalendarOptions = {},
): TagCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feed = deriveTagFeed(seeds, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_TAGS,
  });
  const items = feed.items ?? [];

  if (items.length === 0) {
    return {
      days: [],
      total: 0,
      total_tags: 0,
      by_project: [],
      newest_tag_at: null,
      generated_at: seeds.now,
    };
  }

  // Attribute each tag's newest live asset to one project with the same stable
  // (created_at, asset_id) tie-break the backend uses, so the per-project
  // breakdown is byte-for-byte identical across both storage adapters.
  const newestAsset = new Map<string, { createdAt: string; assetId: string; projectId: string }>();
  for (const asset of seeds.assets) {
    if ((asset.status ?? "ready") === "deleted") continue;
    if (options.projectId !== undefined && asset.project_id !== options.projectId) continue;
    for (const tag of new Set((asset.tags ?? []).filter((value) => value.length > 0))) {
      const current = newestAsset.get(tag);
      if (
        current === undefined ||
        asset.created_at > current.createdAt ||
        (asset.created_at === current.createdAt && asset.id > current.assetId)
      ) {
        newestAsset.set(tag, {
          createdAt: asset.created_at,
          assetId: asset.id,
          projectId: asset.project_id,
        });
      }
    }
  }

  const projectCounts = (tags: string[]): TagCalendarProjectCount[] => {
    const counts = new Map<string, number>();
    for (const tag of tags) {
      const entry = newestAsset.get(tag);
      if (entry !== undefined) counts.set(entry.projectId, (counts.get(entry.projectId) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([project_id, count]) => ({ project_id, tags: count }))
      .sort(compareProjectCounts);
  };

  const grouped = new Map<string, string[]>();
  for (const item of items) {
    // ISO-8601 UTC timestamps sort chronologically; the first ten characters
    // are the UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.newest_asset_at.slice(0, 10);
    const tags = grouped.get(day) ?? [];
    tags.push(item.tag);
    grouped.set(day, tags);
  }

  const days: TagCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, tags]) => ({ date, count: tags.length, by_project: projectCounts(tags) }));

  let newest: TagFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.newest_asset_at > newest.newest_asset_at ||
      (item.newest_asset_at === newest.newest_asset_at && item.tag > newest.tag)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_tags: items.length,
    by_project: projectCounts(items.map((item) => item.tag)),
    newest_tag_at: newest?.newest_asset_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/tags/calendar` request. */
export function tagCalendarQueryParams(
  options: TagCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
