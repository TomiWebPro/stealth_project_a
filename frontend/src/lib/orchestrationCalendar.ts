/**
 * Authoritative orchestration calendar derivation + query helpers (C434 follow-up).
 *
 * The backend (`OrchestrationCalendarRepository`) keeps no second index: it reuses
 * the very same plan/run projection as `GET /orchestration/feed` (with an
 * effectively unlimited limit), then buckets each item by the UTC calendar day of
 * its `created_at`. The feed already joins runs back to their plan for project
 * attribution (skipping orphans) and applies the optional project/kind scopes, so
 * the calendar inherits identical filtering and 404 behaviour.
 * `lib/orchestrationCalendar` reproduces that derivation by building the feed
 * through `lib/orchestrationFeed`, so the feed, the orchestration stats and this
 * daily view can never drift in mock mode either and the parity guard can drive
 * both transports over the very same seeds.
 *
 * Only days that actually contain plans/runs are emitted, ordered newest-first by
 * ISO date. Each day carries a zero-filled `OrchestrationCalendarKindCount`
 * breakdown over the canonical `OrchestrationFeedKind` order (plan/run, the same
 * contract `/orchestration/feed` uses). `total` (active days), `total_items` and
 * `by_kind` describe the whole filtered scope before the `limit` page; counts and
 * recency are never bounded by the page.
 */

import { ApiError } from "../api/client";
import { deriveOrchestrationFeed } from "./orchestrationFeed";
import { ORCHESTRATION_FEED_KINDS } from "./orchestrationFeed";
import type { OrchestrationFeedOptions } from "./orchestrationFeed";
import type {
  OrchestrationCalendar,
  OrchestrationCalendarDay,
  OrchestrationCalendarKindCount,
  OrchestrationFeedKind,
  OrchestrationPlan,
  OrchestrationRun,
  Project,
} from "./types";

/** Optional scope + filter + page bounds mirrored from the authoritative `/orchestration/calendar` endpoint. */
export interface OrchestrationCalendarOptions {
  readonly projectId?: string;
  readonly kind?: OrchestrationFeedKind;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived plan/run
// (mirrors backend `_ALL_ITEMS`).
const ALL_ITEMS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `project_id`, optional enum `kind` and bounded
 * `limit` validation so mock and live fail identically with the shared normalized
 * error envelope. An unknown (but well-formed) project is a 404 checked by the
 * fetch layer against the project seeds, matching the backend feed guard.
 */
export function validateOrchestrationCalendarArgs(
  options: OrchestrationCalendarOptions = {},
): void {
  if (options.projectId !== undefined && !UUID_PATTERN.test(options.projectId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project id.",
      details: [{ field: "project_id", message: "project_id must be a valid UUID" }],
    });
  }
  if (options.kind !== undefined && !ORCHESTRATION_FEED_KINDS.includes(options.kind)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid orchestration feed kind.",
      details: [{ field: "kind", message: "kind must be one of plan, run" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Orchestration calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily orchestration calendar exactly as the backend repository does:
 * build the newest-first plan/run feed over the authoritative stores (unlimited so
 * the breakdowns cover every item), optionally scope it by project/kind, zero-fill
 * `by_kind` over the canonical `OrchestrationFeedKind` order for the whole scope,
 * group items by their own UTC `created_at` day with a zero-filled per-day kind
 * breakdown, emit only active days ordered newest-first by ISO date, and take the
 * newest item by `(created_at, kind, id)`. `total` counts distinct active days and
 * `total_items` the plan/run records, both before the `limit` page.
 */
export function deriveOrchestrationCalendar(
  plans: readonly OrchestrationPlan[],
  runs: readonly OrchestrationRun[],
  projects: readonly Project[],
  now: string,
  options: OrchestrationCalendarOptions = {},
): OrchestrationCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: OrchestrationFeedOptions = {
    ...(options.projectId ? { projectId: options.projectId } : {}),
    ...(options.kind ? { kind: options.kind } : {}),
    limit: ALL_ITEMS,
  };
  const feed = deriveOrchestrationFeed(plans, runs, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallKinds = new Map<OrchestrationFeedKind, number>();
  for (const kind of ORCHESTRATION_FEED_KINDS) overallKinds.set(kind, 0);
  for (const item of items) {
    overallKinds.set(item.kind, (overallKinds.get(item.kind) ?? 0) + 1);
  }
  const byKind: OrchestrationCalendarKindCount[] = ORCHESTRATION_FEED_KINDS.map((kind) => ({
    kind,
    count: overallKinds.get(kind) ?? 0,
  }));

  // Group plans/runs by the UTC day of their creation time (ISO dates sort
  // chronologically).
  const grouped = new Map<string, OrchestrationFeedKind[]>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    const kinds = grouped.get(day);
    if (kinds === undefined) grouped.set(day, [item.kind]);
    else kinds.push(item.kind);
  }

  const days: OrchestrationCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, kinds]) => {
      const dayKinds = new Map<OrchestrationFeedKind, number>();
      for (const kind of ORCHESTRATION_FEED_KINDS) dayKinds.set(kind, 0);
      for (const kind of kinds) dayKinds.set(kind, (dayKinds.get(kind) ?? 0) + 1);
      return {
        date,
        count: kinds.length,
        by_kind: ORCHESTRATION_FEED_KINDS.map((kind) => ({
          kind,
          count: dayKinds.get(kind) ?? 0,
        })),
      };
    });

  // The feed orders items newest-first by (created_at, kind, id), which is the
  // same maximum the backend takes over (created_at, kind, str(id)).
  const newestAt = items[0]?.created_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_items: feed.total,
    by_kind: byKind,
    newest_item_at: newestAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/orchestration/calendar` request. */
export function orchestrationCalendarQueryParams(
  options: OrchestrationCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { project_id: options.projectId, kind: options.kind, limit: options.limit };
}
