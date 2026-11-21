/**
 * Authoritative user/community statistics contracts.
 * Mirrors backend/app/schemas/user_stats.py — do not change one side without the other.
 */

import type { Timestamp } from "./common";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";

/** Workspace/community metrics derived from the authoritative auth store. */
export interface UserStats {
  total_users: number;
  with_avatar: number;
  total_memberships: number;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  average_memberships_per_user?: number;
  newest_user_at?: Timestamp | null;
  generated_at: Timestamp;
}
