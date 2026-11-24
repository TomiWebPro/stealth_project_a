/**
 * Authoritative workspace membership-board contracts.
 * Mirrors backend/app/schemas/workspace_memberships.py — do not change one side without the other.
 * org_id/role narrow rows, total and breakdowns together.
 */

import type { Email, Timestamp, Uuid } from "./common";
import type { MemberRole } from "./auth";
import type { MembershipOverviewCounts } from "./membershipOverview";
import type { OrganizationMemberCount, RoleMemberCount } from "./organizationStats";

/** One org membership in the workspace board, derived authoritatively. */
export interface WorkspaceMembershipRow {
  org_id: Uuid;
  org_name: string;
  org_slug: string;
  user_id: Uuid;
  email: Email;
  display_name: string;
  avatar_url?: string | null;
  role: MemberRole;
  joined_at: Timestamp;
  counts: MembershipOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-membership snapshots. */
export interface WorkspaceMembershipBoard {
  memberships?: WorkspaceMembershipRow[];
  total: number;
  by_role?: RoleMemberCount[];
  by_organization?: OrganizationMemberCount[];
  generated_at: Timestamp;
}
