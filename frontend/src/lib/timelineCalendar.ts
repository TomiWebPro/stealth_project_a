/**
 * Authoritative timeline activity calendar derivation + query helpers (C378
 * follow-up).
 *
 * The backend (`TimelineCalendarRepository`) keeps no second index: it reuses
 * the very same cross-domain derivation as the unified timeline feed with an
 * effectively unlimited limit, then buckets those entries by UTC calendar day.
 * `lib/timelineCalendar` reproduces that derivation by building the feed through
 * `lib/timeline`, so the feed, the stats snapshot and this daily view can never
 * drift in mock mode either and the parity guard can drive both transports over
 * the same seeds.
 */

import { ApiError } from "../api/client";
import { deriveTimeline, type TimelineSeeds } from "./timeline";
import type {
  TimelineCalendar,
  TimelineCalendarDay,
  TimelineEntry,
  TimelineKindCount,
} from "./types";

/** Optional filters mirrored from the authoritative `/timeline/calendar` endpoint. */
export interface TimelineCalendarOptions {
  readonly projectId?: string;
  readonly limit?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The feed caps its HTTP page at 100; the calendar asks for every entry. */
const ALL_ENTRIES = 1_000_000_000;
export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;

/**
 * Mirror the router's optional-UUID `project_id` and bounded `limit` validation
 * so mock and live fail identically with the shared normalized error envelope.
 * An unknown (but well-formed) project is checked against the project seeds by
 * the mock fetch and raises a normalized 404, matching the backend's feed guard.
 */
export function validateTimelineCalendarArgs(options: TimelineCalendarOptions = {}): void {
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
      message: "Timeline calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily activity calendar exactly as the backend repository does:
 * build the newest-first feed over the authoritative stores (unlimited so the
 * breakdowns cover every entry), reuse the feed's zero-filled `by_kind` buckets
 * for the whole scope, group entries by their UTC calendar day with a
 * zero-filled per-kind breakdown per day, emit only active days ordered
 * newest-first by ISO date, and take the newest entry by `(occurred_at, id)`.
 * `total` counts distinct active days and `total_entries` the entries, both
 * before the `limit` page; counts/recency are never bounded by the page.
 */
export function deriveTimelineCalendar(
  seeds: TimelineSeeds,
  options: TimelineCalendarOptions = {},
): TimelineCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feed = deriveTimeline(seeds, {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    limit: ALL_ENTRIES,
  });
  const entries: TimelineEntry[] = feed.items ?? [];

  // The feed's `by_kind` is already zero-filled in canonical kind order over the
  // whole filtered scope, so reuse it verbatim for both breakdown levels.
  const kinds = (feed.by_kind ?? []).map((bucket) => bucket.kind);
  const wholeKinds = new Map((feed.by_kind ?? []).map((bucket) => [bucket.kind, bucket.count]));
  const byKind: TimelineKindCount[] = kinds.map((kind) => ({
    kind,
    count: wholeKinds.get(kind) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const entry of entries) {
    // `occurred_at` is an ISO-8601 UTC timestamp; its first ten characters are
    // the UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = entry.occurred_at.slice(0, 10);
    let dayKinds = grouped.get(day);
    if (dayKinds === undefined) {
      dayKinds = new Map<string, number>();
      grouped.set(day, dayKinds);
    }
    dayKinds.set(entry.kind, (dayKinds.get(entry.kind) ?? 0) + 1);
  }

  const days: TimelineCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayKinds]) => ({
      date,
      count: [...dayKinds.values()].reduce((sum, n) => sum + n, 0),
      by_kind: kinds.map((kind) => ({ kind, count: dayKinds.get(kind) ?? 0 })),
    }));

  let newest: TimelineEntry | undefined;
  for (const entry of entries) {
    if (
      newest === undefined ||
      entry.occurred_at > newest.occurred_at ||
      (entry.occurred_at === newest.occurred_at && entry.id > newest.id)
    ) {
      newest = entry;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_entries: feed.total,
    by_kind: byKind,
    newest_entry_at: newest?.occurred_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/timeline/calendar` request. */
export function timelineCalendarQueryParams(
  options: TimelineCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, limit: options.limit };
}
