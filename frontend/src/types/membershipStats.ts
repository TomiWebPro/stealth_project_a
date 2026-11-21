/**
 * Authoritative workspace membership statistics contracts.
 * Mirrors backend/app/schemas/membership_stats.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";

/** Workspace-wide membership metrics derived from the authoritative auth store. */
export interface MembershipStats {
  total_memberships: number;
  total_organizations: number;
  total_users: number;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  average_memberships_per_user?: number;
  newest_membership_at?: Timestamp | null;
  generated_at: Timestamp;
}
