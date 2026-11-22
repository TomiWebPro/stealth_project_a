/**
 * Authoritative asset lineage calendar derivation + query helpers (C430 follow-up).
 *
 * The backend (`LineageCalendarRepository`) keeps no second index: it reuses the
 * very same typed-relationship projection as `GET /lineage/feed` (with an
 * effectively unlimited limit), then buckets each link by the UTC calendar day of
 * its `created_at`. The feed already attributes each link to the project of its
 * source asset, excludes links from soft-deleted/unknown sources and applies the
 * optional project scope, so the calendar inherits identical filtering and 404
 * behaviour. `lib/lineageCalendar` reproduces that derivation by building the feed
 * through `lib/lineageFeed`, so the feed, the lineage stats and this daily view can
 * never drift in mock mode either and the parity guard can drive both transports
 * over the very same seeds.
 *
 * Only days that actually contain relationships are emitted, ordered newest-first
 * by ISO date. Each day carries a zero-filled `LineageTypeCount` breakdown over
 * the canonical `RelationshipType` order (the same contract `/lineage/stats`
 * uses). `total` (active days), `total_relationships` and `by_type` describe the
 * whole filtered scope before the `limit` page; counts and recency are never
 * bounded by the page.
 */

import { ApiError } from "../api/client";
import { deriveLineageFeed } from "./lineageFeed";
import type { LineageFeedOptions } from "./lineageFeed";
import type { AssetRelationshipRecord } from "./lineageStats";
import { LINEAGE_RELATIONSHIP_TYPES } from "./lineageStats";
import type {
  Asset,
  LineageCalendar,
  LineageCalendarDay,
  LineageTypeCount,
  Project,
  RelationshipType,
} from "./types";

/** Optional scope + page bounds mirrored from the authoritative `/lineage/calendar` endpoint. */
export interface LineageCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived link
// (mirrors backend `_ALL_LINKS`).
const ALL_LINKS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is a 404 checked by the fetch layer
 * against the project seeds, matching the backend feed guard.
 */
export function validateLineageCalendarArgs(options: LineageCalendarOptions = {}): void {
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
      message: "Lineage calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily lineage calendar exactly as the backend repository does: build
 * the newest-first typed-relationship feed over the authoritative store (unlimited
 * so the breakdowns cover every link), optionally scope it by project, zero-fill
 * `by_type` over the canonical `RelationshipType` order for the whole scope, group
 * links by their own UTC `created_at` day with a zero-filled per-day type
 * breakdown, emit only active days ordered newest-first by ISO date, and take the
 * newest link by `(created_at, id)`. `total` counts distinct active days and
 * `total_relationships` the links, both before the `limit` page.
 */
export function deriveLineageCalendar(
  relationships: readonly AssetRelationshipRecord[],
  assets: readonly Asset[],
  projects: readonly Project[],
  now: string,
  options: LineageCalendarOptions = {},
): LineageCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: LineageFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_LINKS,
  };
  const feed = deriveLineageFeed(relationships, assets, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallTypes = new Map<RelationshipType, number>();
  for (const type of LINEAGE_RELATIONSHIP_TYPES) overallTypes.set(type, 0);
  for (const item of items) {
    overallTypes.set(item.type, (overallTypes.get(item.type) ?? 0) + 1);
  }
  const byType: LineageTypeCount[] = LINEAGE_RELATIONSHIP_TYPES.map((type) => ({
    type,
    count: overallTypes.get(type) ?? 0,
  }));

  // Group relationships by the UTC day of their creation time (ISO dates sort
  // chronologically).
  const grouped = new Map<string, RelationshipType[]>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    const types = grouped.get(day);
    if (types === undefined) grouped.set(day, [item.type]);
    else types.push(item.type);
  }

  const days: LineageCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, types]) => {
      const dayTypes = new Map<RelationshipType, number>();
      for (const type of LINEAGE_RELATIONSHIP_TYPES) dayTypes.set(type, 0);
      for (const type of types) dayTypes.set(type, (dayTypes.get(type) ?? 0) + 1);
      return {
        date,
        count: types.length,
        by_type: LINEAGE_RELATIONSHIP_TYPES.map((type) => ({
          type,
          count: dayTypes.get(type) ?? 0,
        })),
      };
    });

  // The feed orders items newest-first by (created_at, id), so the first item is
  // already the deterministic newest-link recency signal.
  const newestAt = items[0]?.created_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_relationships: feed.total,
    by_type: byType,
    newest_relationship_at: newestAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/lineage/calendar` request. */
export function lineageCalendarQueryParams(
  options: LineageCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
