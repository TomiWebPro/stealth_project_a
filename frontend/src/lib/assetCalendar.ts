/**
 * Authoritative asset calendar derivation + query helpers (C390 follow-up).
 *
 * The backend (`AssetCalendarRepository`) keeps no second index: it reuses the
 * very same asset projection as `/assets/feed` with an effectively unlimited
 * limit, then buckets each live asset by its own UTC calendar day. `lib/assetCalendar`
 * reproduces that derivation by building the feed through `lib/assetFeed`, so the
 * feed, the inventory stats and this daily view can never drift in mock mode
 * either and the parity guard can drive both transports over the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveAssetFeed } from "./assetFeed";
import type { AssetFeedOptions } from "./assetFeed";
import { ASSET_TYPES } from "./assetStats";
import type {
  Asset,
  AssetCalendar,
  AssetCalendarDay,
  AssetFeedItem,
  AssetType,
  AssetTypeCount,
  Project,
} from "./types";

/** Optional filters mirrored from the authoritative `/assets/calendar` endpoint. */
export interface AssetCalendarOptions {
  readonly projectId?: string;
  readonly type?: AssetType;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived asset (mirrors backend
// `_ALL_ASSETS`).
const ALL_ASSETS = 1_000_000_000;

/**
 * Mirror the router's optional-UUID `project_id`, canonical `type` and bounded
 * `limit` validation so mock and live fail identically with the shared normalized
 * error envelope. An unknown (but well-formed) project is checked against the
 * project seeds by the mock fetch, matching the backend's feed guard.
 */
export function validateAssetCalendarArgs(options: AssetCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.type !== undefined && !ASSET_TYPES.includes(options.type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid asset type.",
      details: [
        {
          field: "type",
          message: `type must be one of ${ASSET_TYPES.join(", ")}`,
        },
      ],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Asset calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily asset calendar exactly as the backend repository does: build
 * the newest-first asset feed over the authoritative stores (unlimited so the
 * breakdowns cover every asset), optionally filter by type, zero-fill `by_type`
 * over the canonical asset type order for the whole scope, group assets by their
 * own UTC calendar day with a zero-filled per-type breakdown per day, emit only
 * active days ordered newest-first by ISO date, and take the newest asset by
 * `(created_at, asset_id)`. `total` counts distinct active days and `total_assets`
 * the assets, both before the `limit` page; counts/recency are never bounded by
 * the page.
 */
export function deriveAssetCalendar(
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: AssetCalendarOptions = {},
): AssetCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: AssetFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_ASSETS,
  };
  const feed = deriveAssetFeed(assets, projects, now, feedOptions);
  const items: AssetFeedItem[] =
    options.type === undefined
      ? [...(feed.items ?? [])]
      : (feed.items ?? []).filter((item) => item.type === options.type);

  const typeCounts = new Map<string, number>();
  for (const item of items) {
    typeCounts.set(item.type, (typeCounts.get(item.type) ?? 0) + 1);
  }
  const byType: AssetTypeCount[] = ASSET_TYPES.map((type) => ({
    type,
    count: typeCounts.get(type) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayTypes = grouped.get(day);
    if (dayTypes === undefined) {
      dayTypes = new Map<string, number>();
      grouped.set(day, dayTypes);
    }
    dayTypes.set(item.type, (dayTypes.get(item.type) ?? 0) + 1);
  }

  const days: AssetCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayTypes]) => ({
      date,
      count: [...dayTypes.values()].reduce((sum, n) => sum + n, 0),
      by_type: ASSET_TYPES.map((type) => ({ type, count: dayTypes.get(type) ?? 0 })),
    }));

  let newest: AssetFeedItem | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.created_at > newest.created_at ||
      (item.created_at === newest.created_at && item.asset_id > newest.asset_id)
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_assets: items.length,
    by_type: byType,
    newest_asset_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/assets/calendar` request. */
export function assetCalendarQueryParams(
  options: AssetCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    type: options.type,
    limit: options.limit,
  };
}
