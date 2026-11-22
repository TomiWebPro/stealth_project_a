/**
 * Authoritative collaboration-calendar derivation + query helpers (C454
 * follow-up).
 *
 * The backend (`CollaborationCalendarRepository`) keeps no second index: it
 * reuses the very same presence/comment signal projection as
 * `GET /collaboration/feed` with an effectively unlimited limit, then buckets
 * each signal by the UTC calendar day of its `occurred_at`. `lib/collaborationCalendar`
 * reproduces that derivation by building the feed through `lib/collaborationFeed`,
 * so the feed, the collaboration-stats snapshot and this daily view can never
 * drift in mock mode either and the parity guard can drive both transports over
 * the very same seeds.
 *
 * Each day carries a zero-filled per-kind breakdown over the canonical
 * `CollaborationSignal` order (presence/comment). Only days that actually
 * contain signals are emitted, ordered newest-first by ISO date for a
 * deterministic cross-adapter page; `total` (active days), `total_signals` and
 * `by_kind` describe the whole filtered scope before the `limit` page.
 * Optional `project_id`/`signal` scopes narrow the same derivation, including
 * the feed's unknown-project 404 behaviour.
 */

import { ApiError } from "../api/client";
import { COLLABORATION_SIGNALS, deriveCollaborationFeed } from "./collaborationFeed";
import type { CollaborationFeedOptions } from "./collaborationFeed";
import type {
  Comment,
  CollaborationCalendar,
  CollaborationCalendarDay,
  CollaborationSignal,
  Presence,
  Project,
} from "./types";

export type { CollaborationCalendar, CollaborationCalendarDay };

/** Optional scope + filter + page bound mirrored from `/collaboration/calendar`. */
export interface CollaborationCalendarOptions {
  readonly projectId?: string;
  readonly signal?: CollaborationSignal;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived signal
// (mirrors backend `_ALL_SIGNALS`).
const ALL_SIGNALS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `signal` and
 * bounded `limit` validation so mock and live fail identically with the shared
 * normalized error envelope. An unknown (but well-formed) project is checked
 * against the project seeds by the mock fetch, matching `projects.get_or_raise`
 * on the backend.
 */
export function validateCollaborationCalendarArgs(
  options: CollaborationCalendarOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.signal !== undefined && !COLLABORATION_SIGNALS.includes(options.signal)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid collaboration signal.",
      details: [{ field: "signal", message: "signal must be presence or comment" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Collaboration calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Python-compatible descending comparison of the recency tie-break key
 * `(occurred_at, str(signal_id), signal, str(project_id))` — identical to the
 * feed repository's `max()` key that selects `newest_signal_at`.
 */
function compareNewest(
  a: { occurred_at: string; signal_id: string; signal: CollaborationSignal; project_id: string },
  b: { occurred_at: string; signal_id: string; signal: CollaborationSignal; project_id: string },
): number {
  if (a.occurred_at !== b.occurred_at) return a.occurred_at > b.occurred_at ? -1 : 1;
  const aId = String(a.signal_id);
  const bId = String(b.signal_id);
  if (aId !== bId) return aId > bId ? -1 : 1;
  if (a.signal !== b.signal) return a.signal > b.signal ? -1 : 1;
  if (a.project_id !== b.project_id) return a.project_id > b.project_id ? -1 : 1;
  return 0;
}

/**
 * Derive the daily collaboration calendar exactly as the backend repository
 * does: build the newest-first signal feed over the authoritative presence/comment
 * stores (unlimited so the breakdowns cover every signal), optionally scope it by
 * project/signal, zero-fill `by_kind` over the canonical signal order for the
 * whole scope, group signals by their own UTC `occurred_at` day with a zero-filled
 * per-day kind breakdown, emit only active days ordered newest-first by ISO date,
 * and take the newest signal's `occurred_at` as the recency signal. `total`
 * counts distinct active days and `total_signals` the signals, both before the
 * `limit` page.
 */
export function deriveCollaborationCalendar(
  presences: readonly Presence[],
  comments: readonly Comment[],
  projects: readonly Project[],
  now: string,
  options: CollaborationCalendarOptions = {},
): CollaborationCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: CollaborationFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
    limit: ALL_SIGNALS,
  };
  const feed = deriveCollaborationFeed(presences, comments, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallCounts = new Map<CollaborationSignal, number>();
  for (const kind of COLLABORATION_SIGNALS) overallCounts.set(kind, 0);
  for (const item of items) {
    overallCounts.set(item.signal, (overallCounts.get(item.signal) ?? 0) + 1);
  }
  const byKind = COLLABORATION_SIGNALS.map((kind) => ({
    kind,
    count: overallCounts.get(kind) ?? 0,
  }));

  // Group signals by the UTC day of their own recency time (ISO dates sort
  // chronologically), mirroring the backend's `.date().isoformat()`.
  const grouped = new Map<string, CollaborationSignal[]>();
  for (const item of items) {
    const day = item.occurred_at.slice(0, 10);
    const kinds = grouped.get(day);
    if (kinds === undefined) grouped.set(day, [item.signal]);
    else kinds.push(item.signal);
  }

  const days: CollaborationCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, kinds]) => {
      const dayCounts = new Map<CollaborationSignal, number>();
      for (const kind of COLLABORATION_SIGNALS) dayCounts.set(kind, 0);
      for (const kind of kinds) dayCounts.set(kind, (dayCounts.get(kind) ?? 0) + 1);
      return {
        date,
        count: kinds.length,
        by_kind: COLLABORATION_SIGNALS.map((kind) => ({ kind, count: dayCounts.get(kind) ?? 0 })),
      };
    });

  // The backend takes `max(items, key=(occurred_at, signal_id, signal,
  // project_id))`; reproduce that exact tie-break rather than relying on the
  // feed's sort order.
  const newest = [...items].sort(compareNewest)[0];

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_signals: feed.total,
    by_kind: byKind,
    newest_signal_at: newest?.occurred_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/collaboration/calendar` request. */
export function collaborationCalendarQueryParams(
  options: CollaborationCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, signal: options.signal, limit: options.limit };
}
