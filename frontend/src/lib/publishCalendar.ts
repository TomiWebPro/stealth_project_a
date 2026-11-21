/**
 * Authoritative publish calendar derivation + query helpers (C398 follow-up).
 *
 * The backend (`PublishCalendarRepository`) keeps no second index: it reuses the
 * very same publish projection as `GET /publishes` with an effectively unlimited
 * limit, then buckets each publication by its receipt's own UTC calendar day.
 * `lib/publishCalendar` reproduces that derivation by building the feed through
 * `lib/publishFeed`, so the feed, the publish stats and this daily view can never
 * drift in mock mode either and the parity guard can drive both transports over
 * the very same seeds.
 */

import { ApiError } from "../api/client";
import { ASSET_TYPES } from "./assetStats";
import { derivePublishFeed } from "./publishFeed";
import type { PublishFeedOptions } from "./publishFeed";
import type {
  Asset,
  AssetTypeCount,
  Project,
  PublishCalendar,
  PublishCalendarDay,
  PublishFeedItem,
} from "./types";

/** Optional filters mirrored from the authoritative `/publishes/calendar` endpoint. */
export interface PublishCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived publish (mirrors backend
// `_ALL_PUBLISHES`).
const ALL_PUBLISHES = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation so
 * mock and live fail identically with the shared normalized error envelope. An
 * unknown (but well-formed) project is checked against the project seeds by the
 * mock fetch, matching the backend's feed-level 404.
 */
export function validatePublishCalendarArgs(options: PublishCalendarOptions = {}): void {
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
      message: "Publish calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily publish calendar exactly as the backend repository does: build
 * the newest-first publish feed over the authoritative store (unlimited so the
 * breakdowns cover every publication), optionally scope it to one project,
 * zero-fill `by_type` over the canonical asset type order for the whole scope,
 * group publications by their receipt's UTC calendar day with a zero-filled
 * per-type breakdown per day, emit only active days ordered newest-first by ISO
 * date, and take the newest publication by `(published_at, asset_id)`. `total`
 * counts distinct active days and `total_published` the publications, both before
 * the `limit` page; counts and recency are never bounded by the page.
 */
export function derivePublishCalendar(
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: PublishCalendarOptions = {},
): PublishCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: PublishFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_PUBLISHES,
  };
  const feed = derivePublishFeed(assets, projects, now, feedOptions);
  const items: PublishFeedItem[] = [...(feed.items ?? [])];

  const typeCounts = new Map<string, number>();
  for (const item of items) {
    typeCounts.set(item.asset_type, (typeCounts.get(item.asset_type) ?? 0) + 1);
  }
  const byType: AssetTypeCount[] = ASSET_TYPES.map((type) => ({
    type,
    count: typeCounts.get(type) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `published_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`. Publishes
    // are bucketed by their delivery day, not by the asset's creation day.
    const day = item.published_at.slice(0, 10);
    let dayTypes = grouped.get(day);
    if (dayTypes === undefined) {
      dayTypes = new Map<string, number>();
      grouped.set(day, dayTypes);
    }
    dayTypes.set(item.asset_type, (dayTypes.get(item.asset_type) ?? 0) + 1);
  }

  const days: PublishCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayTypes]) => ({
      date,
      count: [...dayTypes.values()].reduce((sum, n) => sum + n, 0),
      by_type: ASSET_TYPES.map((type) => ({ type, count: dayTypes.get(type) ?? 0 })),
    }));

  let newest: PublishFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.published_at > newest.published_at ||
      (item.published_at === newest.published_at && item.asset_id > newest.asset_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_published: items.length,
    by_type: byType,
    newest_published_at: newest?.published_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/publishes/calendar` request. */
export function publishCalendarQueryParams(
  options: PublishCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
