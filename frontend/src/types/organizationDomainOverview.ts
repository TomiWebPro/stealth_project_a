/**
 * Authoritative organization-domain overview contracts.
 * Mirrors backend/app/schemas/organization_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OrganizationFeedItem } from "./organizationFeed";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";

/** Whole-scope membership totals derived from the authoritative auth store. */
export interface OrganizationDomainOverviewCounts {
  total_organizations: number;
  total_members: number;
  total_users: number;
  average_members_per_org: number;
}

/** An organization-domain dashboard snapshot: stats-shared totals/breakdowns + recent orgs. */
export interface OrganizationDomainOverview {
  counts: OrganizationDomainOverviewCounts;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  recent_organizations?: OrganizationFeedItem[];
  newest_org_at?: Timestamp | null;
  generated_at: Timestamp;
}
