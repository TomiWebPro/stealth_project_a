/**
 * Authoritative user/account feed derivation + query helpers (C341 follow-up).
 *
 * The backend (`UserFeedRepository`) keeps no second index: it derives a newest-
 * first, workspace-wide feed of accounts fresh from the authoritative `USERS`
 * collection — the same store `/users` lists and `/users/stats` aggregates — so
 * the three views can never drift. A per-account `membership_count` is joined
 * from the authoritative `MEMBERS` store; membership documents carry an extra
 * `_org_id` discriminator (the same shape `OrganizationStatsRepository` and
 * `UserStatsRepository` rebuild), so orphan/malformed memberships are skipped.
 * An optional `org_id` narrows only those membership counts — the account list
 * and `total` stay global, exactly as `/users/stats?org_id=` behaves. Ordering
 * is by descending `(created_at, user_id)` so the newest account comes first
 * with a stable id tie-break, and `total` counts the whole feed before the
 * `limit` page.
 *
 * `lib/userFeed` reproduces that derivation over the same seeds so mock mode
 * stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data.
 */

import { ApiError } from "../api/client";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User, UserFeed, UserFeedItem } from "./types";

/** Optional scope/page bound mirrored from the authoritative `/users/feed` endpoint. */
export interface UserFeedOptions {
  readonly orgId?: string;
  readonly limit?: number;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's `org_id` and `limit` validation so mock and live fail
 * identically with the shared 422 envelope.
 */
export function validateUserFeedArgs(options: UserFeedOptions = {}): void {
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
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

/**
 * Derive the account feed exactly as the backend repository does: count only
 * memberships that resolve to an organization in scope (an org scope narrows
 * that set, an unknown org yields zero counts), sort newest-first with a
 * descending user-id tie-break, and apply the `limit` page. `total` counts the
 * whole feed before paging, and `avatar_url` is normalized to `null` to match
 * the backend wire shape.
 */
export function deriveUserFeed(
  users: readonly User[],
  organizations: readonly Organization[],
  members: readonly OrganizationMemberRecord[],
  now: string,
  options: UserFeedOptions = {},
): UserFeed {
  const { limit = DEFAULT_LIMIT } = options;
  const organizationsInScope = options.orgId
    ? organizations.filter((organization) => organization.id === options.orgId)
    : organizations;
  const orgIds = new Set(organizationsInScope.map((organization) => organization.id));

  const membershipCounts = new Map<string, number>();
  for (const member of members) {
    if (orgIds.has(member.org_id)) {
      membershipCounts.set(member.user_id, (membershipCounts.get(member.user_id) ?? 0) + 1);
    }
  }

  const sorted = [...users].sort(
    (a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
  );
  const items: UserFeedItem[] = sorted.map((user) => ({
    user_id: user.id,
    email: user.email,
    display_name: user.display_name,
    avatar_url: user.avatar_url ?? null,
    membership_count: membershipCounts.get(user.id) ?? 0,
    created_at: user.created_at,
  }));

  return {
    items: items.slice(0, limit),
    total: items.length,
    generated_at: now,
  };
}

/** Query-string values for the live `/users/feed` request. */
export function userFeedQueryParams(
  options: UserFeedOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, limit: options.limit };
}
