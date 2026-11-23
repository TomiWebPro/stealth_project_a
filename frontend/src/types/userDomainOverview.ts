/**
 * Authoritative user-domain overview contracts.
 * Mirrors backend/app/schemas/user_domain_overview.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";
import type { UserFeedItem } from "./userFeed";

/** Whole-scope community totals derived from the authoritative auth store. */
export interface UserDomainOverviewCounts {
  total_users: number;
  with_avatar: number;
  total_memberships: number;
  average_memberships_per_user?: number;
}

/** A user-domain dashboard snapshot: stats-shared totals/breakdowns + recent users. */
export interface UserDomainOverview {
  counts: UserDomainOverviewCounts;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  recent_users?: UserFeedItem[];
  newest_user_at?: Timestamp | null;
  generated_at: Timestamp;
}
