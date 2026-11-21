/**
 * Authoritative membership-feed derivation + query helpers (membership-feed follow-up).
 *
 * The backend (`MembershipFeedRepository`) keeps no second index: it derives a
 * newest-first, workspace-wide feed of organization memberships fresh from the
 * authoritative `MEMBERS` collection — the same store `/orgs/{id}/members` lists —
 * joining organization identity from `ORGANIZATIONS` and avatar URLs from `USERS`.
 * A missing org keeps the link with a stable "Unknown organization" fallback so
 * one bad org cannot drop a valid membership. Ordering is by descending
 * `(joined_at, org_id, user_id)` for deterministic cross-adapter ordering, and
 * `total` counts every membership in scope before the `limit` page is applied.
 * An optional `org_id` scope yields an empty page for an unknown-but-valid org;
 * a malformed id, invalid role or out-of-range `limit` uses the shared 422
 * envelope.
 *
 * The wire shape is declared here (as with `lib/exports`) rather than in
 * `src/types`, so the shared contract surface is untouched. `lib/membershipFeed`
 * reproduces the backend derivation over the same seeds so mock mode stays at
 * feature parity with live mode and the parity guard can drive both transports
 * over identical data.
 */

import { ApiError } from "../api/client";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { MemberRole, MembershipFeed, MembershipFeedItem, Organization, User } from "./types";

export type { MembershipFeed, MembershipFeedItem };

/** Optional scopes/page bound mirrored from the authoritative `/memberships/feed` endpoint. */
export interface MembershipFeedOptions {
  readonly orgId?: string;
  readonly role?: MemberRole;
  readonly limit?: number;
}

/** Seeds the derivation reads, all sourced from the same authoritative stores. */
export interface MembershipFeedSeeds {
  readonly organizations: readonly Organization[];
  readonly users: readonly User[];
  readonly members: readonly OrganizationMemberRecord[];
  /** Injected clock value (`generated_at`); fixed in mock tests for determinism. */
  readonly now: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

/**
 * Mirror the router's optional-UUID `org_id`, canonical `role` and `limit`
 * (ge=1, le=200) validation so mock and live fail identically with the shared
 * normalized error envelope. An unknown-but-valid org is not an error — it
 * yields an empty page.
 */
export function validateMembershipFeedArgs(options: MembershipFeedOptions = {}): void {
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
  if (
    options.limit !== undefined &&
    (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_LIMIT)
  ) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Feed limit must be between 1 and 200.",
      details: [{ field: "limit", message: "limit must be between 1 and 200" }],
    });
  }
}

/**
 * Derive the membership feed exactly as the backend repository does: skip
 * memberships outside scope, join org identity/avatar with stable fallbacks,
 * sort newest-first with `(org_id, user_id)` id tie-breaks and apply the `limit`
 * page. `total` counts the whole scope before paging. An empty scope yields an
 * empty feed (never an error).
 */
export function deriveMembershipFeed(
  seeds: MembershipFeedSeeds,
  options: MembershipFeedOptions = {},
): MembershipFeed {
  const { limit = DEFAULT_LIMIT } = options;
  const organizations = new Map(seeds.organizations.map((org) => [org.id, org]));
  const users = new Map(seeds.users.map((user) => [user.id, user]));

  const items: MembershipFeedItem[] = [];
  for (const member of seeds.members) {
    if (options.orgId !== undefined && member.org_id !== options.orgId) continue;
    if (options.role !== undefined && member.role !== options.role) continue;

    const organization = organizations.get(member.org_id);
    const user = users.get(member.user_id);
    items.push({
      org_id: member.org_id,
      org_name: organization?.name ?? "Unknown organization",
      org_slug: organization?.slug ?? "unknown",
      user_id: member.user_id,
      email: member.email,
      display_name: member.display_name,
      avatar_url: user?.avatar_url ?? null,
      role: member.role,
      joined_at: member.joined_at,
    });
  }

  items.sort(
    (a, b) =>
      b.joined_at.localeCompare(a.joined_at) ||
      b.org_id.localeCompare(a.org_id) ||
      b.user_id.localeCompare(a.user_id),
  );

  return {
    items: items.slice(0, limit),
    total: items.length,
    generated_at: seeds.now,
  };
}

/** Query-string values for the live `/memberships/feed` request. */
export function membershipFeedQueryParams(
  options: MembershipFeedOptions = {},
): Record<string, string | number | undefined> {
  return { org_id: options.orgId, role: options.role, limit: options.limit };
}
