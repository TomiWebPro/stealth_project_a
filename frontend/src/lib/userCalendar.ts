/**
 * Authoritative user/account calendar derivation + query helpers (C462
 * follow-up).
 *
 * The backend (`UserCalendarRepository`) keeps no second index: it buckets the
 * very same account projection as `GET /users/feed` by the UTC calendar day of
 * each user's `created_at`, and takes the in-scope membership total from
 * `GET /users/stats` so the feed, the community-stats snapshot and this daily
 * view can never drift in mock mode either. `lib/userCalendar` reproduces that
 * derivation through `lib/userFeed` and `lib/userStats`, so the parity guard can
 * drive both transports over the very same seeds.
 *
 * Each active day carries a zero-filled avatar-coverage breakdown over the
 * canonical `UserAvatar` order (`with_avatar` / `without_avatar`); every account
 * belongs to exactly one bucket, so a day's buckets sum to its account count
 * and the whole-scope `by_avatar` sums to `total_users`. Only days that actually
 * contain accounts are emitted, ordered newest-first by ISO date for a
 * deterministic cross-adapter page. `total` (active days), `total_users`,
 * `total_memberships` and `by_avatar` describe the whole scope before the
 * `limit` page; an `org_id` narrows only the membership total, matching the feed
 * and stats repositories.
 */

import { ApiError } from "../api/client";
import type { OrganizationMemberRecord } from "./organizationStats";
import { deriveUserFeed } from "./userFeed";
import type { UserFeedOptions } from "./userFeed";

import { deriveUserStats } from "./userStats";
import type { UserStatsSeeds } from "./userStats";
import type {
  Organization,
  User,
  UserAvatar,
  UserCalendar,
  UserCalendarDay,
} from "./types";

export type { UserCalendar, UserCalendarDay };

/** Canonical avatar-coverage order, matching `get_args(UserAvatar)` on the backend. */
export const USER_AVATARS: readonly UserAvatar[] = ["with_avatar", "without_avatar"];

/** Optional scope/page bound mirrored from the authoritative `/users/calendar` endpoint. */
export interface UserCalendarOptions {
  readonly orgId?: string;
  readonly limit?: number;
}

export const DEFAULT_CALENDAR_LIMIT = 30;
export const MAX_CALENDAR_LIMIT = 365;
// The feed caps its page at the HTTP layer (Query le=200); the repository itself
// has no cap, so an effectively unlimited limit yields every derived account
// (mirrors backend `_ALL_USERS`).
const ALL_USERS = 1_000_000_000;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` and bounded `limit` validation so
 * mock and live fail identically with the shared normalized error envelope.
 */
export function validateUserCalendarArgs(options: UserCalendarOptions = {}): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_CALENDAR_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "User calendar limit must be between 1 and 365.",
      details: [{ field: "limit", message: "limit must be between 1 and 365" }],
    });
  }
}

/** `with_avatar` when the account has an avatar URL, `without_avatar` otherwise. */
function bucket(hasAvatar: boolean): UserAvatar {
  return hasAvatar ? "with_avatar" : "without_avatar";
}

/**
 * Derive the daily account calendar exactly as the backend repository does:
 * build the newest-first account feed over the authoritative users/organizations/
 * members stores (unlimited so the breakdowns cover every account), take the
 * in-scope membership total from the stats derivation, zero-fill `by_avatar`
 * over the canonical avatar order for the whole scope, group accounts by the UTC
 * day of their own `created_at` with a zero-filled per-day avatar breakdown,
 * emit only active days ordered newest-first by ISO date, and take the newest
 * account's `created_at` as the recency signal. `total` counts distinct active
 * days and `total_users` the accounts, both before the `limit` page.
 */
export function deriveUserCalendar(
  users: readonly User[],
  organizations: readonly Organization[],
  members: readonly OrganizationMemberRecord[],
  now: string,
  options: UserCalendarOptions = {},
): UserCalendar {
  const { limit = DEFAULT_CALENDAR_LIMIT } = options;
  const feedOptions: UserFeedOptions = {
    ...(options.orgId ? { orgId: options.orgId } : {}),
    limit: ALL_USERS,
  };
  const feed = deriveUserFeed(users, organizations, members, now, feedOptions);
  const items = feed.items ?? [];
  const statsSeeds: UserStatsSeeds = { users, organizations, members, now };
  const totalMemberships = deriveUserStats(statsSeeds, {
    ...(options.orgId ? { orgId: options.orgId } : {}),
  }).total_memberships;

  const overallCounts = new Map<UserAvatar, number>();
  for (const avatar of USER_AVATARS) overallCounts.set(avatar, 0);
  for (const item of items) {
    const avatar = bucket(Boolean(item.avatar_url));
    overallCounts.set(avatar, (overallCounts.get(avatar) ?? 0) + 1);
  }
  const byAvatar = USER_AVATARS.map((avatar) => ({
    avatar,
    users: overallCounts.get(avatar) ?? 0,
  }));

  // Group accounts by the UTC day they were created (ISO dates sort
  // chronologically), mirroring the backend's `.date().isoformat()`.
  const grouped = new Map<string, boolean[]>();
  for (const item of items) {
    const day = item.created_at.slice(0, 10);
    const avatars = grouped.get(day);
    if (avatars === undefined) grouped.set(day, [Boolean(item.avatar_url)]);
    else avatars.push(Boolean(item.avatar_url));
  }

  const days: UserCalendarDay[] = [...grouped.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, avatars]) => {
      const dayCounts = new Map<UserAvatar, number>();
      for (const avatar of USER_AVATARS) dayCounts.set(avatar, 0);
      for (const hasAvatar of avatars) {
        const avatar = bucket(hasAvatar);
        dayCounts.set(avatar, (dayCounts.get(avatar) ?? 0) + 1);
      }
      return {
        date,
        count: avatars.length,
        by_avatar: USER_AVATARS.map((avatar) => ({
          avatar,
          users: dayCounts.get(avatar) ?? 0,
        })),
      };
    });

  // The backend takes `max(items, key=(created_at, str(user_id)))`; reproduce
  // that exact tie-break rather than relying on the feed's sort order.
  const newest = [...items].sort(
    (a, b) => b.created_at.localeCompare(a.created_at) || b.user_id.localeCompare(a.user_id),
  )[0];

  return {
    days: days.slice(0, limit),
    total: days.length,
    total_users: feed.total,
    total_memberships: totalMemberships,
    with_avatar: overallCounts.get("with_avatar") ?? 0,
    by_avatar: byAvatar,
    newest_user_at: newest?.created_at ?? null,
    generated_at: now,
  };
}

/** Query-string values for the live `/users/calendar` request. */
export function userCalendarQueryParams(
  options: UserCalendarOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, limit: options.limit };
}
