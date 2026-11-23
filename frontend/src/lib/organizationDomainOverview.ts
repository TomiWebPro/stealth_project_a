/**
 * Authoritative organization-domain overview derivation + query helpers (C541
 * follow-up).
 *
 * The backend (`OrganizationDomainOverviewRepository`) keeps no second index: it
 * combines two existing authoritative projections so the snapshot cannot drift —
 * `OrganizationStatsRepository.stats` supplies the whole-scope membership totals,
 * the zero-filled role/per-organization breakdowns and newest-organization
 * recency, while `OrganizationFeedRepository.feed` supplies the bounded
 * newest-first page of recent organizations. Both read the same authoritative
 * auth store, so removing the router leaves no collection behind.
 *
 * `lib/organizationDomainOverview` reproduces that derivation by reusing
 * `deriveOrganizationStats`/`deriveOrganizationFeed` over the same seeds, so the
 * stats, feed and overview views cannot disagree in mock mode either and the
 * parity guard can drive both transports over identical data. Only
 * `recent_organizations` is bounded by `recent_limit`; counts and breakdowns
 * always describe the whole filtered scope. An optional `org_id` narrows both
 * source views identically, and router-style 422 validation is mirrored here.
 */

import { ApiError } from "../api/client";
import { deriveOrganizationFeed } from "./organizationFeed";
import {
  deriveOrganizationStats,
  validateOrganizationStatsArgs,
} from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  Organization,
  OrganizationDomainOverview,
  Project,
  User,
} from "./types";

/** Optional filters/page bound mirrored from the authoritative `/orgs/overview` endpoint. */
export interface OrganizationDomainOverviewOptions {
  readonly orgId?: string;
  readonly recentLimit?: number;
}

/** How many recent organizations the page includes by default (matches the router). */
export const DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT = 5;

/** Upper bound on `recent_limit` from the router's `Query(ge=1, le=50)`. */
const MAX_RECENT_LIMIT = 50;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope. Organization-id validation is shared with
 * `/orgs/stats` so the two views cannot drift; `recent_limit` uses the overview
 * router's own 1..50 range.
 */
export function validateOrganizationDomainOverviewArgs(
  options: OrganizationDomainOverviewOptions = {},
): void {
  validateOrganizationStatsArgs({ orgId: options.orgId });
  const { recentLimit } = options;
  if (
    recentLimit !== undefined &&
    (!Number.isInteger(recentLimit) || recentLimit < 1 || recentLimit > MAX_RECENT_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Recent organization limit must be between 1 and 50.",
      details: [{ field: "recent_limit", message: "recent_limit must be between 1 and 50" }],
    });
  }
}

/**
 * Derive the organization dashboard snapshot exactly as the backend repository
 * does: whole-scope totals, zero-filled role/per-organization breakdowns and
 * recency come from the stats projection, while only `recent_organizations` comes
 * from the feed projection (bounded by `recent_limit`, defaulting to 5). Both
 * views are scoped identically by `org_id`; an unknown-but-valid org yields a
 * zero-filled snapshot (never an error) and the global user total is unaffected.
 */
export function deriveOrganizationDomainOverview(
  organizations: readonly Organization[],
  members: readonly OrganizationMemberRecord[],
  users: readonly User[],
  projects: readonly Project[],
  now: string,
  options: OrganizationDomainOverviewOptions = {},
): OrganizationDomainOverview {
  const stats = deriveOrganizationStats(organizations, members, users, now, {
    orgId: options.orgId,
  });
  const feed = deriveOrganizationFeed(organizations, members, projects, now, {
    orgId: options.orgId,
    limit: options.recentLimit ?? DEFAULT_ORGANIZATION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  });

  return {
    counts: {
      total_organizations: stats.total_organizations,
      total_members: stats.total_members,
      total_users: stats.total_users,
      average_members_per_org: stats.average_members_per_org ?? 0,
    },
    by_role: stats.by_role,
    by_organization: stats.by_organization,
    // Whole-scope breakdowns above are never bounded by the recent-org page.
    recent_organizations: feed.items,
    newest_org_at: stats.newest_org_at,
    generated_at: now,
  };
}

/** Query-string values for the live `/orgs/overview` request. */
export function organizationDomainOverviewQueryParams(
  options: OrganizationDomainOverviewOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, recent_limit: options.recentLimit };
}
