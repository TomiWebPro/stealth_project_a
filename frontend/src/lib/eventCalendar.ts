/**
 * Authoritative job event calendar derivation + query helpers (C418 follow-up).
 *
 * The backend (`EventCalendarRepository`) keeps no second index: it reuses the
 * very same event projection as `GET /events/feed` (with an effectively
 * unlimited limit), then buckets each event by the UTC calendar day of its
 * timestamp. The feed already joins events to their parent jobs for
 * operation/project identity (skipping orphans) and applies the optional
 * project/type scopes, so the calendar inherits identical filtering and 404
 * behaviour. `lib/eventCalendar` reproduces that derivation by building the feed
 * through `lib/eventFeed`, so the feed, the event stats and this daily view can
 * never drift in mock mode either and the parity guard can drive both transports
 * over the very same seeds.
 *
 * Only days that actually contain events are emitted, ordered newest-first by
 * ISO date. Each day carries a zero-filled event-type breakdown over the
 * canonical `JobEventType` order. `total` (active days), `total_events` and
 * `by_type` describe the whole filtered scope before the `limit` page; counts and
 * recency are never bounded by the page.
 */

import { ApiError } from "../api/client";
import { deriveEventFeed } from "./eventFeed";
import type { EventFeedOptions } from "./eventFeed";
import { JOB_EVENT_TYPES } from "./eventStats";
import type {
  EventCalendar,
  EventCalendarDay,
  EventTypeCount,
  Job,
  JobEvent,
  JobEventType,
  Project,
} from "./types";

/** Optional scope + filter + page bounds mirrored from the authoritative `/events/calendar` endpoint. */
export interface EventCalendarOptions {
  readonly projectId?: string;
  readonly type?: JobEventType;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived event
// (mirrors backend `_ALL_EVENTS`).
const ALL_EVENTS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, event `type` and bounded `limit`
 * validation so mock and live fail identically with the shared normalized error
 * envelope. An unknown (but well-formed) project is a 404 checked by the fetch
 * layer against the project seeds, matching the backend feed guard.
 */
export function validateEventCalendarArgs(options: EventCalendarOptions = {}): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.type !== undefined && !JOB_EVENT_TYPES.includes(options.type)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid event type.",
      details: [
        {
          field: "type",
          message: "type must be one of status, progress, intermediate, result, error, log",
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
      message: "Event calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily event calendar exactly as the backend repository does: build
 * the newest-first event feed over the authoritative store (unlimited so the
 * breakdowns cover every event), optionally scope it by project/type, zero-fill
 * `by_type` over the canonical `JobEventType` order for the whole scope, group
 * events by their own UTC timestamp day with a zero-filled per-day type
 * breakdown, emit only active days ordered newest-first by ISO date, and take the
 * newest event by `(timestamp, job_id, seq)`. `total` counts distinct active days
 * and `total_events` the events, both before the `limit` page; counts and recency
 * are never bounded by the page.
 */
export function deriveEventCalendar(
  events: readonly JobEvent[],
  jobs: readonly Job[],
  projects: readonly Project[],
  now: string,
  options: EventCalendarOptions = {},
): EventCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: EventFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.type ? { type: options.type } : {}),
    limit: ALL_EVENTS,
  };
  const feed = deriveEventFeed(events, jobs, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallTypes = new Map<JobEventType, number>();
  for (const type of JOB_EVENT_TYPES) overallTypes.set(type, 0);
  for (const item of items) {
    overallTypes.set(item.type, (overallTypes.get(item.type) ?? 0) + 1);
  }
  const byType: EventTypeCount[] = JOB_EVENT_TYPES.map((type) => ({
    type,
    count: overallTypes.get(type) ?? 0,
  }));

  // Group events by their UTC timestamp day (ISO dates sort chronologically).
  const grouped = new Map<string, JobEventType[]>();
  for (const item of items) {
    // `timestamp` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.timestamp.slice(0, 10);
    const types = grouped.get(day);
    if (types === undefined) grouped.set(day, [item.type]);
    else types.push(item.type);
  }

  const days: EventCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, types]) => {
      const dayTypes = new Map<JobEventType, number>();
      for (const type of JOB_EVENT_TYPES) dayTypes.set(type, 0);
      for (const type of types) dayTypes.set(type, (dayTypes.get(type) ?? 0) + 1);
      return {
        date,
        count: types.length,
        by_type: JOB_EVENT_TYPES.map((type) => ({ type, count: dayTypes.get(type) ?? 0 })),
      };
    });

  let newest: (typeof items)[number] | undefined;
  for (const item of items) {
    if (
      newest === undefined ||
      item.timestamp > newest.timestamp ||
      (item.timestamp === newest.timestamp &&
        (item.job_id > newest.job_id ||
          (item.job_id === newest.job_id && item.seq > newest.seq)))
    ) {
      newest = item;
    }
  }

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_events: feed.total,
    by_type: byType,
    newest_event_at: newest?.timestamp ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/events/calendar` request. */
export function eventCalendarQueryParams(
  options: EventCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    project_id: options.projectId,
    type: options.type,
    limit: options.limit,
  };
}
