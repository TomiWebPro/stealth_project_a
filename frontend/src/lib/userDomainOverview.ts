/**
 * Authoritative user-domain overview derivation + query helpers (C550 follow-up).
 *
 * The backend (`UserDomainOverviewRepository`) keeps no second index: it combines
 * two existing authoritative projections so the snapshot cannot drift —
 * `UserStatsRepository.stats` supplies the whole-scope community totals, the
 * zero-filled role/per-organization breakdowns, the 3-decimal average and the
 * newest-account recency, while `UserFeedRepository.feed` supplies the bounded
 * newest-first page of recent accounts. Both read the same authoritative auth
 * store, so removing the router leaves no collection behind.
 *
 * `lib/userDomainOverview` reproduces that derivation by reusing
 * `deriveUserStats`/`deriveUserFeed` over the same seeds, so the stats, feed and
 * overview views cannot disagree in mock mode either and the parity guard can
 * drive both transports over identical data. Only `recent_users` is bounded by
 * `recent_limit`; counts, breakdowns and recency always describe the whole
 * filtered scope. An optional `org_id` narrows both source views identically,
 * and router-style 422 validation is mirrored here.
 */

import { ApiError } from "../api/client";
import { deriveUserFeed } from "./userFeed";
import { deriveUserStats, validateUserStatsArgs } from "./userStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User, UserDomainOverview } from "./types";

/** Optional filters/page bound mirrored from the authoritative `/users/overview` endpoint. */
export interface UserDomainOverviewOptions {
  readonly orgId?: string;
  readonly recentLimit?: number;
}

/** How many recent accounts the page includes by default (matches the router). */
export const DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Upper bound on `recent_limit` from the router's `Query(ge=1, le=50)`. */
const MAX_RECENT_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Organization-id validation is shared with
 * `/users/stats` so the two views cannot drift; `recent_limit` uses the overview
 * router's own 1..50 range.
 */
export function validateUserDomainOverviewArgs(
  options: UserDomainOverviewOptions = {},
): void {
  validateUserStatsArgs({ orgId: options.orgId });
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Recent user limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the user dashboard snapshot exactly as the backend repository does:
 * whole-scope totals, zero-filled role/per-organization breakdowns, the
 * 3-decimal average and newest-account recency come from the stats projection,
 * while only `recent_users` comes from the feed projection (bounded by
 * `recent_limit`, defaulting to 5). Both views are scoped identically by
 * `org_id`; an unknown-but-valid org yields global user totals with zero-filled
 * memberships (never an error).
 */
export function deriveUserDomainOverview(
  users: readonly User[],
  organizations: readonly Organization[],
  members: readonly OrganizationMemberRecord[],
  now: string,
  options: UserDomainOverviewOptions = {},
): UserDomainOverview {
  const stats = deriveUserStats({ users, organizations, members, now }, {
    orgId: options.orgId,
  });
  const feed = deriveUserFeed(users, organizations, members, now, {
    orgId: options.orgId,
    limit: options.recentLimit ?? DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT,
  });

  return {
    counts: {
      total_users: stats.total_users,
      with_avatar: stats.with_avatar,
      total_memberships: stats.total_memberships,
      average_memberships_per_user: stats.average_memberships_per_user ?? 0,
    },
    by_role: stats.by_role,
    by_organization: stats.by_organization,
    // Whole-scope breakdowns above are never bounded by the recent-user page.
    recent_users: feed.items,
    newest_user_at: stats.newest_user_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/users/overview` request. */
export function userDomainOverviewQueryParams(
  options: UserDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, recent_limit: options.recentLimit };
}
