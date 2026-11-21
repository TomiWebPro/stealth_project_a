/**
 * Authoritative membership statistics derivation + query helpers (C361 follow-up).
 *
 * The backend (`MembershipStatsRepository`) derives the whole snapshot fresh from
 * the authoritative `MEMBERS`/`ORGANIZATIONS` collections on every call — no
 * second index. `lib/membershipStats` reproduces that derivation over the same
 * seeds so mock mode stays at feature parity with live mode and the parity guard
 * can drive both transports over identical data.
 *
 * Membership documents carry an extra `org_id` discriminator (the backend's
 * `_org_id`); members whose organization is absent are skipped, so the unscoped
 * snapshot agrees with `/orgs/stats` (same role/org breakdowns and member total)
 * and `/users/stats` (same membership total). `by_role` is zero-filled over the
 * canonical member-role order and `by_organization` is sorted by descending
 * member count then organization id. Optional `org_id`/`role` scopes narrow the
 * projection before aggregation; an unknown-but-valid org yields a zero-filled
 * snapshot (never a 404) and a malformed id/role uses the shared 422 envelope.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  MemberRole,
  MembershipStats,
  Organization,
  OrganizationMemberCount,
  RoleMemberCount,
} from "./types";

export type { MembershipStats };

/** Optional scopes mirrored from the authoritative `/memberships/stats` endpoint. */
export interface MembershipStatsOptions {
  readonly orgId?: string;
  readonly role?: MemberRole;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MembershipStatsSeeds {
  readonly organizations: readonly Organization[];
  readonly members: readonly OrganizationMemberRecord[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` and canonical `role` validation so
 * mock and live fail identically with the shared normalized error envelope. An
 * unknown-but-valid org is not an error — it yields a zero-filled snapshot.
 */
export function validateMembershipStatsArgs(options: MembershipStatsOptions = {}): void {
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
}

/** Python-compatible 3-decimal rounding for the derived per-user average. */
function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/**
 * Derive membership metrics exactly as the backend repository does: scope the
 * organizations, skip memberships outside that scope (or with a non-matching
 * role), zero-fill role buckets, count members per organization sorted by
 * descending count then org id, and count distinct in-scope users. The average
 * is `total_memberships / total_users` (3 decimals, `0.0` with no users) and
 * recency is the newest `joined_at` in scope. An empty scope yields zero counts,
 * zero-filled arrays and a `null` recency (never an error).
 */
export function deriveMembershipStats(
  seeds: MembershipStatsSeeds,
  options: MembershipStatsOptions = {},
): MembershipStats {
  const organizations = options.orgId
    ? seeds.organizations.filter((organization) => organization.id === options.orgId)
    : seeds.organizations;
  const orgIds = new Set(organizations.map((organization) => organization.id));
  const members = seeds.members.filter(
    (member) =>
      orgIds.has(member.org_id) &&
      (options.role === undefined || member.role === options.role),
  );

  const roleCounts: Record<MemberRole, number> = { owner: 0, admin: 0, member: 0, viewer: 0 };
  const orgCounts = new Map<string, number>();
  for (const organization of organizations) orgCounts.set(organization.id, 0);
  const users = new Set<string>();
  for (const member of members) {
    roleCounts[member.role] = (roleCounts[member.role] ?? 0) + 1;
    orgCounts.set(member.org_id, (orgCounts.get(member.org_id) ?? 0) + 1);
    users.add(member.user_id);
  }

  const byRole: RoleMemberCount[] = MEMBER_ROLES.map((role) => ({
    role,
    members: roleCounts[role] ?? 0,
  }));
  const byOrganization: OrganizationMemberCount[] = [...orgCounts.entries()]
    .map(([orgId, count]) => ({ org_id: orgId, members: count }))
    .sort((a, b) => b.members - a.members || a.org_id.localeCompare(b.org_id));

  const totalMemberships = members.length;
  const totalUsers = users.size;
  let newest: string | null = null;
  for (const member of members) {
    if (newest === null || member.joined_at > newest) newest = member.joined_at;
  }

  return {
    total_memberships: totalMemberships,
    total_organizations: organizations.length,
    total_users: totalUsers,
    by_role: byRole,
    by_organization: byOrganization,
    average_memberships_per_user: totalUsers ? round3(totalMemberships / totalUsers) : 0.0,
    newest_membership_at: newest,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/memberships/stats` request. */
export function membershipStatsQueryParams(
  options: MembershipStatsOptions = {},
): Record<string, string | undefined> {
  return { org_id: options.orgId, role: options.role };
}
