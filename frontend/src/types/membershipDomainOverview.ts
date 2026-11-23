/**
 * Authoritative membership-domain overview contracts.
 * Mirrors backend/app/schemas/membership_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { MembershipFeedItem } from "./membershipFeed";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";

/** Whole-scope membership totals derived from the authoritative auth store. */
export interface MembershipDomainOverviewCounts {
  total_memberships: number;
  total_organizations: number;
  total_users: number;
  average_memberships_per_user: number;
}

/** A membership dashboard snapshot: stats-shared totals/breakdowns + a member page. */
export interface MembershipDomainOverview {
  counts: MembershipDomainOverviewCounts;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  recent_memberships?: MembershipFeedItem[];
  newest_membership_at?: Timestamp | null;
  generated_at: Timestamp;
}
