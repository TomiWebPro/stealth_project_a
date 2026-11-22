/**
 * Authoritative organization-calendar derivation + query helpers (C458
 * follow-up).
 *
 * The backend (`OrganizationCalendarRepository`) keeps no second index: it
 * reuses the very same organization projection as `GET /orgs/feed` with an
 * effectively unlimited limit, then buckets each organization by the UTC
 * calendar day of its `created_at`. `lib/organizationCalendar` reproduces that
 * derivation by building the feed through `lib/organizationFeed`, so the feed,
 * the organization-stats snapshot and this daily view can never drift in mock
 * mode either and the parity guard can drive both transports over the very same
 * seeds.
 *
 * Each active day carries a zero-filled per-activity breakdown over the
 * canonical `OrganizationActivity` order (active when the organization has at
 * least one member, empty otherwise), derived from the member counts the feed
 * joins from the authoritative `MEMBERS` store. Only days that actually contain
 * organizations are emitted, ordered newest-first by ISO date for a
 * deterministic cross-adapter page; `total` (active days), `total_organizations`
 * and `by_activity` describe the whole scope before the `limit` page.
 */

import { ApiError } from "../api/client";
import { deriveOrganizationFeed } from "./organizationFeed";
import type { OrganizationFeedOptions } from "./organizationFeed";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  Organization,
  OrganizationActivity,
  OrganizationCalendar,
  OrganizationCalendarDay,
  Project,
} from "./types";

export type { OrganizationCalendar, OrganizationCalendarDay };

/** Canonical adoption-activity order, matching `get_args(OrganizationActivity)` on the backend. */
export const ORGANIZATION_ACTIVITIES: readonly OrganizationActivity[] = ["active", "empty"];

/** Optional page bound mirrored from the authoritative `/orgs/calendar` endpoint. */
export interface OrganizationCalendarOptions {
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived organization
// (mirrors backend `_ALL_ORGS`).
const ALL_ORGS = 1_000_000_000;

/**
 * Mirror the router's bounded `limit` validation so mock and live fail
 * identically with the shared normalized error envelope.
 */
export function validateOrganizationCalendarArgs(options: OrganizationCalendarOptions = {}): void {
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Organization calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/** `active` when the organization has at least one member, `empty` otherwise. */
function bucket(memberCount: number): OrganizationActivity {
  return memberCount > 0 ? "active" : "empty";
}

/**
 * Derive the daily organization calendar exactly as the backend repository
 * does: build the newest-first organization feed over the authoritative
 * organizations/members/projects stores (unlimited so the breakdowns cover every
 * organization), zero-fill `by_activity` over the canonical activity order for
 * the whole scope, group organizations by the UTC day of their own `created_at`
 * with a zero-filled per-day activity breakdown, emit only active days ordered
 * newest-first by ISO date, and take the newest organization's `created_at` as
 * the recency signal. `total` counts distinct active days and
 * `total_organizations` the organizations, both before the `limit` page.
 */
export function deriveOrganizationCalendar(
  organizations: readonly Organization[],
  members: readonly OrganizationMemberRecord[],
  projects: readonly Project[],
  now: string,
  options: OrganizationCalendarOptions = {},
): OrganizationCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: OrganizationFeedOptions = { limit: ALL_ORGS };
  const feed = deriveOrganizationFeed(organizations, members, projects, now, feedOptions);
  const items = feed.items ?? [];

  const overallCounts = new Map<OrganizationActivity, number>();
  for (const activity of ORGANIZATION_ACTIVITIES) overallCounts.set(activity, 0);
  for (const item of items) {
    const activity = bucket(item.member_count);
    overallCounts.set(activity, (overallCounts.get(activity) ?? 0) + 1);
  }
  const byActivity = ORGANIZATION_ACTIVITIES.map((activity) => ({
    activity,
    organizations: overallCounts.get(activity) ?? 0,
  }));

  // Group organizations by the UTC day they were created (ISO dates sort
  // chronologically), mirroring the backend's `.date().isoformat()`.
  const grouped = new Map<string, number[]>();
  for (const item of items) {
    const day = item.created_at.slice(0, 10);
    const counts = grouped.get(day);
    if (counts === undefined) grouped.set(day, [item.member_count]);
    else counts.push(item.member_count);
  }

  const days: OrganizationCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, memberCounts]) => {
      const dayCounts = new Map<OrganizationActivity, number>();
      for (const activity of ORGANIZATION_ACTIVITIES) dayCounts.set(activity, 0);
      for (const count of memberCounts) {
        const activity = bucket(count);
        dayCounts.set(activity, (dayCounts.get(activity) ?? 0) + 1);
      }
      return {
        date,
        count: memberCounts.length,
        by_activity: ORGANIZATION_ACTIVITIES.map((activity) => ({
          activity,
          organizations: dayCounts.get(activity) ?? 0,
        })),
      };
    });

  // The backend takes `max(items, key=(created_at, str(org_id)))`; reproduce
  // that exact tie-break rather than relying on the feed's sort order.
  const newest = [...items].sort(
    (a, b) => b.created_at.localeCompare(a.created_at) || b.org_id.localeCompare(a.org_id),
  )[0];

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_organizations: feed.total,
    by_activity: byActivity,
    newest_organization_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/orgs/calendar` request. */
export function organizationCalendarQueryParams(
  options: OrganizationCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { limit: options.limit };
}
