/**
 * Authoritative workspace user-board contracts.
 * Mirrors backend/app/schemas/workspace_users.py — do not change one side without the other.
 */

import type { Email, Timestamp, Uuid } from "./common";
import type { RoleMemberCount } from "./organizationStats";
import type { UserMembership, UserOverviewCounts } from "./userOverview";

/** One account in the workspace board, derived from authoritative stores. */
export interface WorkspaceUserRow {
  user_id: Uuid;
  email: Email;
  display_name: string;
  avatar_url?: string | null;
  created_at: Timestamp;
  counts: UserOverviewCounts;
  memberships?: UserMembership[];
}

/** A bounded, deterministic page of authoritative per-user snapshots. */
export interface WorkspaceUserBoard {
  users?: WorkspaceUserRow[];
  total: number;
  by_role?: RoleMemberCount[];
  generated_at: Timestamp;
}
