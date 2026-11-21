/**
 * Authoritative activity calendar derivation + query helpers (C382 follow-up).
 *
 * The backend (`ActivityCalendarRepository`) keeps no second index: it reuses the
 * very same workspace activity event derivation as `/activity` (and the
 * `/activity/stats` snapshot) with an effectively unlimited limit, then buckets
 * each event by its own UTC calendar day. `lib/activityCalendar` reproduces that
 * derivation by building the feed through `lib/activity`, so the feed, the stats
 * snapshot and this daily view can never drift in mock mode either and the parity
 * guard can drive both transports over the very same seeds.
 */

import { ApiError } from "../api/client";
import { deriveActivityFeed } from "./activity";
import { ACTIVITY_STAT_KINDS, ALL_ACTIVITY_EVENTS } from "./activityStats";
import type {
  ActivityCalendar,
  ActivityCalendarDay,
  ActivityEvent,
  ActivityKindCount,
  Asset,
  Comment,
  Job,
} from "./types";

/** Optional filters mirrored from the authoritative `/activity/calendar` endpoint. */
export interface ActivityCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the mock fetch and raises a normalized 404, matching the backend's feed guard.
 */
export function validateActivityCalendarArgs(options: ActivityCalendarOptions = {}): void {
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
      message: "Activity calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily activity calendar exactly as the backend repository does:
 * build the newest-first feed over the authoritative stores (unlimited so the
 * breakdowns cover every event), zero-fill `by_kind` over the canonical activity
 * kinds for the whole scope, group events by their own UTC calendar day with a
 * zero-filled per-kind breakdown per day, emit only active days ordered
 * newest-first by ISO date, and take the newest event by `(timestamp, id)`.
 * `total` counts distinct active days and `total_events` the events, both before
 * the `limit` page; counts/recency are never bounded by the page.
 */
export function deriveActivityCalendar(
  assets: readonly Asset[],
  jobs: readonly Job[],
  comments: readonly Comment[],
  now: string,
  options: ActivityCalendarOptions = {},
): ActivityCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feed = deriveActivityFeed(assets, jobs, comments, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_ACTIVITY_EVENTS,
  });
  const events: ActivityEvent[] = feed.events ?? [];

  const kindCounts = new Map<string, number>();
  for (const event of events) {
    kindCounts.set(event.kind, (kindCounts.get(event.kind) ?? 0) + 1);
  }
  const byKind: ActivityKindCount[] = ACTIVITY_STAT_KINDS.map((kind) => ({
    kind,
    count: kindCounts.get(kind) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const event of events) {
    // `timestamp` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = event.timestamp.slice(0, 10);
    let dayKinds = grouped.get(day);
    if (dayKinds === undefined) {
      dayKinds = new Map<string, number>();
      grouped.set(day, dayKinds);
    }
    dayKinds.set(event.kind, (dayKinds.get(event.kind) ?? 0) + 1);
  }

  const days: ActivityCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayKinds]) => ({
      date,
      count: [...dayKinds.values()].reduce((sum, n) => sum + n, 0),
      by_kind: ACTIVITY_STAT_KINDS.map((kind) => ({ kind, count: dayKinds.get(kind) ?? 0 })),
    }));

  let newest: ActivityEvent | undefined;
  for (const event of events) {
    if (
      newest === undefined ||
      event.timestamp > newest.timestamp ||
      (event.timestamp === newest.timestamp && event.id > newest.id)
    ) {
      newest = event;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_events: feed.total,
    by_kind: byKind,
    newest_event_at: newest?.timestamp ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/activity/calendar` request. */
export function activityCalendarQueryParams(
  options: ActivityCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
