import { describe, expect, it } from "vitest";

import {
  DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveUserDomainOverview,
  userDomainOverviewQueryParams,
  validateUserDomainOverviewArgs,
} from "./userDomainOverview";
import { deriveUserFeed } from "./userFeed";
import { deriveUserStats } from "./userStats";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const ORG_A = "0b5c1e2a-0000-4000-8000-0000000000aa";
const ORG_B = "0b5c1e2a-0000-4000-8000-0000000000bb";

const ORGANIZATIONS: readonly Organization[] = [
  { id: ORG_A, name: "Studio Northlight", slug: "studio-northlight", created_at: "2026-01-01T00:00:00.000Z" },
  { id: ORG_B, name: "Studio Southlight", slug: "studio-southlight", created_at: "2026-02-01T00:00:00.000Z" },
];

const USERS: readonly User[] = [
  { id: "user-1", email: "a@studio.local", display_name: "A", created_at: "2026-03-01T00:00:00.000Z", avatar_url: "https://example.test/a.png" },
  { id: "user-2", email: "b@studio.local", display_name: "B", created_at: "2026-03-02T00:00:00.000Z" },
  { id: "user-3", email: "c@studio.local", display_name: "C", created_at: "2026-03-03T00:00:00.000Z" },
];

const MEMBERS: readonly OrganizationMemberRecord[] = [
  { org_id: ORG_A, user_id: "user-1", email: "a@studio.local", display_name: "A", role: "owner", joined_at: NOW },
  { org_id: ORG_A, user_id: "user-2", email: "b@studio.local", display_name: "B", role: "admin", joined_at: NOW },
  { org_id: ORG_B, user_id: "user-3", email: "c@studio.local", display_name: "C", role: "member", joined_at: NOW },
];

describe("deriveUserDomainOverview", () => {
  it("returns a zero-filled snapshot for an empty scope", () => {
    const overview = deriveUserDomainOverview([], [], [], NOW);
    expect(overview.counts).toEqual({
      total_users: 0,
      with_avatar: 0,
      total_memberships: 0,
      average_memberships_per_user: 0,
    });
    expect(overview.by_role).toEqual(MEMBER_ROLES.map((role) => ({ role, members: 0 })));
    expect(overview.by_organization).toEqual([]);
    expect(overview.recent_users).toEqual([]);
    expect(overview.newest_user_at).toBeNull();
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveUserDomainOverview(USERS, ORGANIZATIONS, MEMBERS, NOW);
    const stats = deriveUserStats(
      { users: USERS, organizations: ORGANIZATIONS, members: MEMBERS, now: NOW },
    );
    const feed = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, {
      limit: DEFAULT_USER_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_users: stats.total_users,
      with_avatar: stats.with_avatar,
      total_memberships: stats.total_memberships,
      average_memberships_per_user: stats.average_memberships_per_user,
    });
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.newest_user_at).toBe(stats.newest_user_at);
    expect(overview.recent_users).toEqual(feed.items);
    expect(overview.counts.total_users).toBe(3);
    expect(overview.counts.with_avatar).toBe(1);
    expect(overview.counts.total_memberships).toBe(3);
  });

  it("bounds only the recent page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveUserDomainOverview(USERS, ORGANIZATIONS, MEMBERS, NOW);
    const limited = deriveUserDomainOverview(USERS, ORGANIZATIONS, MEMBERS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_organization).toEqual(whole.by_organization);
    expect(limited.newest_user_at).toBe(whole.newest_user_at);
    expect(limited.recent_users).toEqual(whole.recent_users?.slice(0, 1));
    expect(limited.recent_users).toHaveLength(1);
  });

  it("narrows the whole snapshot by org_id identically to stats/feed", () => {
    const scoped = deriveUserDomainOverview(USERS, ORGANIZATIONS, MEMBERS, NOW, {
      orgId: ORG_A,
    });
    const stats = deriveUserStats(
      { users: USERS, organizations: ORGANIZATIONS, members: MEMBERS, now: NOW },
      { orgId: ORG_A },
    );
    const feed = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, { orgId: ORG_A });

    expect(scoped.counts.total_memberships).toBe(2);
    // The user total and avatar count are global and ignore the org scope.
    expect(scoped.counts.total_users).toBe(3);
    expect(scoped.counts.with_avatar).toBe(1);
    expect(scoped.counts).toEqual({
      total_users: stats.total_users,
      with_avatar: stats.with_avatar,
      total_memberships: stats.total_memberships,
      average_memberships_per_user: stats.average_memberships_per_user,
    });
    expect(scoped.recent_users).toEqual(feed.items);
    // Newest-first: user-3 is newest but has no membership in the ORG_A scope.
    expect(scoped.recent_users?.[0]?.user_id).toBe("user-3");
    expect(scoped.recent_users?.[0]?.membership_count).toBe(0);
    expect(scoped.recent_users?.find((item) => item.user_id === "user-1")?.membership_count).toBe(1);
  });

  it("zero-fills an unknown-but-valid org scope without erroring", () => {
    const unknown = "0b5c1e2a-0000-4000-8000-0000000000ff";
    const empty = deriveUserDomainOverview(USERS, ORGANIZATIONS, MEMBERS, NOW, {
      orgId: unknown,
    });
    expect(empty.counts.total_memberships).toBe(0);
    expect(empty.by_role).toEqual(MEMBER_ROLES.map((role) => ({ role, members: 0 })));
    expect(empty.by_organization).toEqual([]);
    expect(empty.counts.total_users).toBe(3);
    expect(empty.recent_users?.every((item) => item.membership_count === 0)).toBe(true);
  });
});

describe("validateUserDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateUserDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateUserDomainOverviewArgs({ orgId: ORG_A, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelope for a malformed org id", () => {
    try {
      validateUserDomainOverviewArgs({ orgId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range recent_limit (%s) with the shared 422 envelope",
    (recentLimit) => {
      try {
        validateUserDomainOverviewArgs({ recentLimit });
        throw new Error("expected validation to throw");
      } catch (error) {
        expect(error).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "recent_limit" }],
        });
      }
    },
  );
});

describe("userDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(userDomainOverviewQueryParams()).toEqual({
      org_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the org scope and recent page bound", () => {
    expect(
      userDomainOverviewQueryParams({ orgId: ORG_A, recentLimit: 2 }),
    ).toEqual({ org_id: ORG_A, recent_limit: 2 });
  });
});
