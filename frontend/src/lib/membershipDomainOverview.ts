/**
 * Authoritative membership-domain overview derivation + query helpers (C564
 * follow-up).
 *
 * The backend (`MembershipDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `MembershipStatsRepository.stats` supplies the whole-scope membership totals,
 * the zero-filled role breakdown, the per-organization member counts and the
 * newest-membership recency, while `MembershipFeedRepository.feed` supplies the
 * bounded newest-first `recent_memberships` page. Both read the same authoritative
 * `MEMBERS`/`ORGANIZATIONS` stores, so removing this router leaves no collection
 * behind.
 *
 * `lib/membershipDomainOverview` reproduces that derivation by reusing
 * `deriveMembershipStats`/`deriveMembershipFeed` over the same seeds, so the
 * stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_memberships` is bounded by `recent_limit`; counts, breakdowns and
 * recency always describe the whole filtered scope. An unknown-but-valid org
 * yields a zero-filled snapshot (never a 404), matching both source views.
 * Router-style 422 validation is mirrored here.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import { deriveMembershipFeed } from "./membershipFeed";
import { deriveMembershipStats } from "./membershipStats";
import type {
  MemberRole,
  MembershipDomainOverview,
  Organization,
  User,
} from "./types";

/** Optional scopes/filter and page bound mirrored from `/memberships/overview`. */
export interface MembershipDomainOverviewOptions {
  readonly orgId?: string;
  readonly role?: MemberRole;
  readonly recentLimit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MembershipDomainOverviewSeeds {
  readonly organizations: readonly Organization[];
  readonly users: readonly User[];
  readonly members: readonly OrganizationMemberRecord[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

export const DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;
const MAX_RECENT_LIMIT = 50;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed `org_id`, an invalid `role`, or
 * a `recent_limit` outside 1..50 is rejected with a 422. An unknown-but-valid
 * org is not an error — it yields a zero-filled snapshot from the derivations.
 */
export function validateMembershipDomainOverviewArgs(
  options: MembershipDomainOverviewOptions = {},
): void {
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
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Membership overview recent limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the membership-domain dashboard snapshot exactly as the backend
 * repository does: the stats-shared whole-scope totals, zero-filled breakdowns
 * and recency are never bounded, while only the newest-first
 * `recent_memberships` page is limited by `recent_limit`. Both projections apply
 * the same org/role scope so the snapshot always agrees with the filtered
 * `/memberships/stats` and `/memberships/feed` views. An empty scope yields zero
 * counts, empty breakdowns, an empty recent page and a `null` recency (never an
 * error).
 */
export function deriveMembershipDomainOverview(
  seeds: MembershipDomainOverviewSeeds,
  options: MembershipDomainOverviewOptions = {},
): MembershipDomainOverview {
  const { recentLimit = DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT } = options;
  const scope = { orgId: options.orgId, role: options.role };
  const stats = deriveMembershipStats(seeds, scope);
  const feed = deriveMembershipFeed(seeds, { ...scope, limit: recentLimit });

  return {
    counts: {
      total_memberships: stats.total_memberships,
      total_organizations: stats.total_organizations,
      total_users: stats.total_users,
      average_memberships_per_user: stats.average_memberships_per_user ?? 0,
    },
    by_role: stats.by_role,
    by_organization: stats.by_organization,
    recent_memberships: feed.items,
    newest_membership_at: stats.newest_membership_at,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/memberships/overview` request. */
export function membershipDomainOverviewQueryParams(
  options: MembershipDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return {
    org_id: options.orgId,
    role: options.role,
    recent_limit: options.recentLimit,
  };
}
