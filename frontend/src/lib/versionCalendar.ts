/**
 * Authoritative asset version calendar derivation + query helpers (C394 follow-up).
 *
 * The backend (`VersionCalendarRepository`) keeps no second index: it reuses the
 * very same version projection as `/versions/feed` with an effectively unlimited
 * limit, then buckets each version by its own UTC calendar day. `lib/versionCalendar`
 * reproduces that derivation by building the feed through `lib/versionFeed`, so the
 * feed, the version stats and this daily view can never drift in mock mode either
 * and the parity guard can drive both transports over the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveVersionFeed } from "./versionFeed";
import type { AssetVersionFeedRecord, VersionFeedOptions } from "./versionFeed";
import type {
  Asset,
  Project,
  VersionCalendar,
  VersionCalendarDay,
  VersionFeedItem,
  VersionNumberCount,
} from "./types";

/** Optional filters mirrored from the authoritative `/versions/calendar` endpoint. */
export interface VersionCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (`le=200`); the repository has no cap,
// so an effectively unlimited limit yields every derived version (mirrors
// backend `_ALL_VERSIONS`).
const ALL_VERSIONS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation so
 * mock and live fail identically with the shared normalized error envelope. An
 * unknown (but well-formed) project is checked against the project seeds by the
 * mock fetch, matching the backend's feed-level 404.
 */
export function validateVersionCalendarArgs(options: VersionCalendarOptions = {}): void {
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
      message: "Version calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily version calendar exactly as the backend repository does: build
 * the newest-first version feed over the authoritative stores (unlimited so the
 * breakdowns cover every version), optionally scope it to one project, zero-fill
 * `by_version` over the ascending version-number buckets for the whole scope,
 * group versions by their own UTC calendar day with a per-version breakdown per
 * day, emit only active days ordered newest-first by ISO date, and take the newest
 * version by `(created_at, asset_id, version)`. `total` counts distinct active days
 * and `total_versions` the version records, both before the `limit` page; counts
 * and recency are never bounded by the page.
 */
export function deriveVersionCalendar(
  versions: readonly AssetVersionFeedRecord[],
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: VersionCalendarOptions = {},
): VersionCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: VersionFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_VERSIONS,
  };
  const feed = deriveVersionFeed(versions, assets, projects, now, feedOptions);
  const items: VersionFeedItem[] = [...(feed.items ?? [])];

  const versionCounts = new Map<number, number>();
  for (const item of items) {
    versionCounts.set(item.version, (versionCounts.get(item.version) ?? 0) + 1);
  }
  const byVersion: VersionNumberCount[] = [...versionCounts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([version, count]) => ({ version, count }));

  const grouped = new Map<string, Map<number, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayVersions = grouped.get(day);
    if (dayVersions === undefined) {
      dayVersions = new Map<number, number>();
      grouped.set(day, dayVersions);
    }
    dayVersions.set(item.version, (dayVersions.get(item.version) ?? 0) + 1);
  }

  const days: VersionCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayVersions]) => ({
      date,
      count: [...dayVersions.values()].reduce((sum, n) => sum + n, 0),
      by_version: [...dayVersions.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([version, count]) => ({ version, count })),
    }));

  let newest: VersionFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.asset_id > newest.asset_id) ||
      (item.created_at === newest.created_at &&
        item.asset_id === newest.asset_id &&
        item.version > newest.version)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_versions: items.length,
    by_version: byVersion,
    newest_version_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/versions/calendar` request. */
export function versionCalendarQueryParams(
  options: VersionCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
