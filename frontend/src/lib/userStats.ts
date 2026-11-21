/**
 * Authoritative user/community statistics derivation + query helpers (C337 follow-up).
 *
 * The backend (`UserStatsRepository`) derives the whole snapshot fresh from the
 * authoritative auth store on every call — users, organizations and membership
 * documents — with no second index. The membership projection deliberately
 * mirrors `OrganizationStatsRepository`: documents carry an extra `_org_id`
 * discriminator, so members with an unknown/malformed organization are skipped.
 * `by_role` is zero-filled over the canonical member-role order and
 * `by_organization` is sorted by descending member count then organization id.
 * An optional `org_id` narrows only the membership breakdowns — user identity
 * metrics stay global.
 *
 * `lib/userStats` reproduces that derivation over the same seeds so mock mode
 * stays at feature parity with live mode and the parity guard can drive both
 * transports over identical data.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type {
  MemberRole,
  Organization,
  OrganizationMemberCount,
  RoleMemberCount,
  User,
  UserStats,
} from "./types";

/** Optional scope mirrored from the authoritative `/users/stats` endpoint. */
export interface UserStatsOptions {
  readonly orgId?: string;
}

/** Seeds the derivation reads, all sourced from the same authoritative auth store. */
export interface UserStatsSeeds {
  readonly users: readonly User[];
  readonly organizations: readonly Organization[];
  readonly members: readonly OrganizationMemberRecord[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's optional-UUID `org_id` validation so mock and live fail
 * identically with the shared 422 envelope. An unknown (but well-formed) org is
 * not an error — the backend yields global user totals with zero-filled
 * membership breakdowns.
 */
export function validateUserStatsArgs(options: UserStatsOptions = {}): void {
  if (options.orgId !== undefined && !UUID_PATTERN.test(options.orgId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid organization id.",
      details: [{ field: "org_id", message: "org_id must be a valid UUID" }],
    });
  }
}

/** Python-compatible 3-decimal rounding for the derived per-user average. */
function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/**
 * Derive community metrics exactly as the backend repository does: zero-filled
 * role buckets, per-organization member counts sorted by descending count then
 * org id, global user/avatar totals, a 3-decimal average and newest-account
 * recency with an id tie-break. Only memberships are narrowed by `org_id`; user
 * identity metrics stay global. An unknown-but-valid org yields global user
 * totals with empty membership breakdowns (never an error).
 */
export function deriveUserStats(
  seeds: UserStatsSeeds,
  options: UserStatsOptions = {},
): UserStats {
  const organizations = options.orgId
    ? seeds.organizations.filter((organization) => organization.id === options.orgId)
    : seeds.organizations;
  const orgIds = new Set(organizations.map((organization) => organization.id));
  // A member whose organization is absent from the store is an orphan document,
  // matching the backend's skip of malformed/_org_id-less member records.
  const members = seeds.members.filter((member) => orgIds.has(member.org_id));

  const roleCounts: Record<MemberRole, number> = { owner: 0, admin: 0, member: 0, viewer: 0 };
  const orgCounts = new Map<string, number>();
  for (const organization of organizations) orgCounts.set(organization.id, 0);
  for (const member of members) {
    roleCounts[member.role] = (roleCounts[member.role] ?? 0) + 1;
    orgCounts.set(member.org_id, (orgCounts.get(member.org_id) ?? 0) + 1);
  }

  const byRole: RoleMemberCount[] = MEMBER_ROLES.map((role) => ({
    role,
    members: roleCounts[role] ?? 0,
  }));
  const byOrganization: OrganizationMemberCount[] = [...orgCounts.entries()]
    .map(([orgId, count]) => ({ org_id: orgId, members: count }))
    .sort((a, b) => b.members - a.members || a.org_id.localeCompare(b.org_id));

  const totalUsers = seeds.users.length;
  let newest: User | undefined;
  for (const user of seeds.users) {
    if (
      !newest ||
      user.created_at > newest.created_at ||
      (user.created_at === newest.created_at && user.id > newest.id)
    ) {
      newest = user;
    }
  }

  return {
    total_users: totalUsers,
    with_avatar: seeds.users.filter((user) => Boolean(user.avatar_url)).length,
    total_memberships: members.length,
    by_role: byRole,
    by_organization: byOrganization,
    average_memberships_per_user: totalUsers ? round3(members.length / totalUsers) : 0.0,
    newest_user_at: newest?.created_at ?? null,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/users/stats` request. */
export function userStatsQueryParams(
  options: UserStatsOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId };
}
