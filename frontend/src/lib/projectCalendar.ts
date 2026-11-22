/**
 * Authoritative project calendar derivation + query helpers (C423 follow-up).
 *
 * The backend (`ProjectCalendarRepository`) keeps no second index: it reuses the
 * very same project projection as `/projects/feed` with an effectively unlimited
 * limit, then buckets each project by its own UTC calendar day. `lib/projectCalendar`
 * reproduces that derivation by building the feed through `lib/projectFeed`, so the
 * feed, the portfolio stats snapshot and this daily view can never drift in mock
 * mode either and the parity guard can drive both transports over the very same
 * seeds.
 */

import { ApiError } from "../api/client";
import { deriveProjectFeed, VALID_PROJECT_LIFECYCLES } from "./projectFeed";
import type { ProjectFeedOptions } from "./projectFeed";
import type {
  Organization,
  Project,
  ProjectCalendar,
  ProjectCalendarDay,
  ProjectLifecycle,
  ProjectLifecycleCount,
} from "./types";

/** Optional scope/page/filter mirrored from the authoritative `/projects/calendar` endpoint. */
export interface ProjectCalendarOptions {
  readonly orgId?: string;
  readonly lifecycle?: ProjectLifecycle;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived project (mirrors backend
// `_ALL_PROJECTS`).
const ALL_PROJECTS = 1_000_000_000;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `org_id`, an unknown `lifecycle`
 * or a `limit` outside 1..365 is rejected with a 422. An unknown-but-valid org
 * is not an error — the derivation simply yields a zero-filled calendar (matching
 * `/projects?org_id=` and `/projects/feed`).
 */
export function validateProjectCalendarArgs(options: ProjectCalendarOptions = {}): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
  if (options.lifecycle !== undefined && !VALID_PROJECT_LIFECYCLES.includes(options.lifecycle)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid project lifecycle.",
      details: [
        {
          field: "lifecycle",
          message: "lifecycle must be one of active, archived",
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
      message: "Project calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily project calendar exactly as the backend repository does: build
 * the newest-first project feed over the authoritative stores (unlimited so the
 * breakdowns cover every project), zero-fill `by_lifecycle` over the canonical
 * lifecycle order for the whole scope, group projects by their own UTC calendar
 * day with a zero-filled per-lifecycle breakdown per day, emit only active days
 * ordered newest-first by ISO date, and take the newest project's `created_at` as
 * the recency signal. `total` counts distinct active days and `total_projects` the
 * projects, both before the `limit` page; counts/recency are never bounded by the
 * page.
 */
export function deriveProjectCalendar(
  projects: readonly Project[],
  organizations: readonly Organization[],
  now: string,
  options: ProjectCalendarOptions = {},
): ProjectCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: ProjectFeedOptions = {
    ...(options.orgId ? { orgId: options.orgId } : {}),
    ...(options.lifecycle ? { lifecycle: options.lifecycle } : {}),
    limit: ALL_PROJECTS,
  };
  const feed = deriveProjectFeed(projects, organizations, now, feedOptions);
  const items = feed.items ?? [];

  const overallLifecycles = new Map<string, number>();
  for (const item of items) {
    overallLifecycles.set(item.lifecycle, (overallLifecycles.get(item.lifecycle) ?? 0) + 1);
  }
  const byLifecycle: ProjectLifecycleCount[] = VALID_PROJECT_LIFECYCLES.map((lifecycle) => ({
    lifecycle,
    count: overallLifecycles.get(lifecycle) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `created_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.created_at.slice(0, 10);
    let dayLifecycles = grouped.get(day);
    if (dayLifecycles === undefined) {
      dayLifecycles = new Map<string, number>();
      grouped.set(day, dayLifecycles);
    }
    dayLifecycles.set(item.lifecycle, (dayLifecycles.get(item.lifecycle) ?? 0) + 1);
  }

  const days: ProjectCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayLifecycles]) => ({
      date,
      count: [...dayLifecycles.values()].reduce((sum, n) => sum + n, 0),
      by_lifecycle: VALID_PROJECT_LIFECYCLES.map((lifecycle) => ({
        lifecycle,
        count: dayLifecycles.get(lifecycle) ?? 0,
      })),
    }));

  // The feed orders items newest-first by (created_at, project_id), so the first
  // item is already the deterministic newest-project recency signal.
  const newestAt = items[0]?.created_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_projects: feed.total,
    by_lifecycle: byLifecycle,
    newest_project_at: newestAt,
    generated_at: now,
  };
}

/** Query-string values for the live `/projects/calendar` request. */
export function projectCalendarQueryParams(
  options: ProjectCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    org_id: options.orgId,
    lifecycle: options.lifecycle,
    limit: options.limit,
  };
}
