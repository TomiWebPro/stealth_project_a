/**
 * Authoritative workspace organization-board contracts.
 * Mirrors backend/app/schemas/workspace_organizations.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { OrganizationOverviewCounts } from "./organizationOverview";
import type { RoleMemberCount } from "./organizationStats";

/** One organization in the workspace board, derived from authoritative stores. */
export interface WorkspaceOrganizationRow {
  org_id: Uuid;
  name: string;
  slug: string;
  created_at: Timestamp;
  counts: OrganizationOverviewCounts;
  by_role?: RoleMemberCount[];
}

/** A bounded, deterministic page of authoritative per-organization snapshots. */
export interface WorkspaceOrganizationBoard {
  organizations?: WorkspaceOrganizationRow[];
  total: number;
  by_role?: RoleMemberCount[];
  generated_at: Timestamp;
}
