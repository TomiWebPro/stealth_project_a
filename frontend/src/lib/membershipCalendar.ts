/**
 * Authoritative membership calendar derivation + query helpers (C439 follow-up).
 *
 * The backend (`MembershipCalendarRepository`) keeps no second index: it reuses the
 * very same membership projection as `/memberships/feed` with an effectively
 * unlimited limit, then buckets each membership by the UTC calendar day of its
 * `joined_at`. `lib/membershipCalendar` reproduces that derivation by building the
 * feed through `lib/membershipFeed`, so the feed, the membership stats snapshot and
 * this daily view can never drift in mock mode either and the parity guard can
 * drive both transports over the very same seeds.
 *
 * Each day carries a zero-filled per-role breakdown reusing the canonical
 * `RoleMemberCount` contract from `/memberships/stats` and `/orgs/stats`. Only
 * days with memberships are emitted, ordered newest-first by ISO date for a
 * deterministic cross-adapter page; `total` (active days), `total_memberships` and
 * `by_role` describe the whole filtered scope before the `limit` page. Optional
 * `org_id`/`role` scopes narrow the same derivation — an unknown-but-valid org
 * yields a zero-filled calendar (matching the feed/stats), never an error.
 */

import { ApiError } from "../api/client";
import { deriveMembershipFeed } from "./membershipFeed";
import type { MembershipFeedOptions } from "./membershipFeed";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  MemberRole,
  MembershipCalendar,
  MembershipCalendarDay,
  Organization,
  RoleMemberCount,
  User,
} from "./types";

export type { MembershipCalendar, MembershipCalendarDay };

/** Optional scope/page/filter mirrored from the authoritative `/memberships/calendar` endpoint. */
export interface MembershipCalendarOptions {
  readonly orgId?: string;
  readonly role?: MemberRole;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MembershipCalendarSeeds {
  readonly organizations: readonly Organization[];
  readonly users: readonly User[];
  readonly members: readonly OrganizationMemberRecord[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The feed caps its page at the HTTP layer; the repository has no cap, so an
// effectively unlimited limit yields every derived membership (mirrors backend
// `_ALL_MEMBERS`).
const ALL_MEMBERS = 1_000_000_000;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `org_id`, an unknown `role` or a
 * `limit` outside 1..365 is rejected with a 422. An unknown-but-valid org is not
 * an error — the derivation simply yields a zero-filled calendar.
 */
export function validateMembershipCalendarArgs(options: MembershipCalendarOptions = {}): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
  if (options.role !== undefined && !MEMBER_ROLES.includes(options.role)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid membership role.",
      details: [{ field: "role", message: "role must be a canonical membership role" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Membership calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/**
 * Derive the daily membership calendar exactly as the backend repository does:
 * build the newest-first membership feed over the authoritative stores
 * (unlimited so the breakdowns cover every membership), zero-fill `by_role` over
 * the canonical role order for the whole scope, group memberships by their own
 * UTC calendar day with a zero-filled per-role breakdown per day, emit only
 * active days ordered newest-first by ISO date, and take the newest membership's
 * `joined_at` as the recency signal. `total` counts distinct active days and
 * `total_memberships` the memberships, both before the `limit` page; counts and
 * recency are never bounded by the page.
 */
export function deriveMembershipCalendar(
  seeds: MembershipCalendarSeeds,
  options: MembershipCalendarOptions = {},
): MembershipCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: MembershipFeedOptions = {
    ...(options.orgId ? { orgId: options.orgId } : {}),
    ...(options.role ? { role: options.role } : {}),
    limit: ALL_MEMBERS,
  };
  const feed = deriveMembershipFeed(
    {
      organizations: seeds.organizations,
      users: seeds.users,
      members: seeds.members,
      now: seeds.now,
    },
    feedOptions,
  );
  const items = feed.items ?? [];

  const overallRoles = new Map<string, number>();
  for (const item of items) {
    overallRoles.set(item.role, (overallRoles.get(item.role) ?? 0) + 1);
  }
  const byRole: RoleMemberCount[] = MEMBER_ROLES.map((role) => ({
    role,
    members: overallRoles.get(role) ?? 0,
  }));

  const grouped = new Map<string, Map<string, number>>();
  for (const item of items) {
    // `joined_at` is an ISO-8601 UTC string; its first ten characters are the
    // UTC calendar day, mirroring the backend's `.date().isoformat()`.
    const day = item.joined_at.slice(0, 10);
    let dayRoles = grouped.get(day);
    if (dayRoles === undefined) {
      dayRoles = new Map<string, number>();
      grouped.set(day, dayRoles);
    }
    dayRoles.set(item.role, (dayRoles.get(item.role) ?? 0) + 1);
  }

  const days: MembershipCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayRoles]) => ({
      date,
      count: [...dayRoles.values()].reduce((sum, n) => sum + n, 0),
      by_role: MEMBER_ROLES.map((role) => ({ role, members: dayRoles.get(role) ?? 0 })),
    }));

  // The feed orders items newest-first by (joined_at, org_id, user_id), so the
  // first item is already the deterministic newest-membership recency signal.
  const newestAt = items[0]?.joined_at ?? null;

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_memberships: feed.total,
    by_role: byRole,
    newest_membership_at: newestAt,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/memberships/calendar` request. */
export function membershipCalendarQueryParams(
  options: MembershipCalendarOptions = {},
): Record<string, string | number | undefined> {
  return {
    org_id: options.orgId,
    role: options.role,
    limit: options.limit,
  };
}
