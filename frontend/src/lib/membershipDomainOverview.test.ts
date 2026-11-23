import { describe, expect, it } from "vitest";

import {
  DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT,
  deriveMembershipDomainOverview,
  membershipDomainOverviewQueryParams,
  validateMembershipDomainOverviewArgs,
} from "./membershipDomainOverview";
import { MEMBER_ROLES } from "./organizationStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import { deriveMembershipFeed } from "./membershipFeed";
import { deriveMembershipStats } from "./membershipStats";
import type { MemberRole, Organization, User } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const O1 = "0b5c1e2a-1000-4000-8000-000000000001";
const O2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";
const U1 = "0b5c1e2a-3000-4000-8000-000000000001";
const U2 = "0b5c1e2a-3000-4000-8000-000000000002";

function organization(id: string): Organization {
  return { id, name: `org-${id}`, slug: `org-${id}`, created_at: "2026-03-18T07:00:00.000Z" };
}

function user(id: string): User {
  return {
    id,
    email: `${id}@example.com`,
    display_name: `user-${id}`,
    created_at: "2026-03-18T07:00:00.000Z",
  };
}

function member(
  orgId: string,
  userId: string,
  role: MemberRole,
  joinedAt: string,
): OrganizationMemberRecord {
  return {
    org_id: orgId,
    user_id: userId,
    email: `${userId}@example.com`,
    display_name: `user-${userId}`,
    role,
    joined_at: joinedAt,
  };
}

const organizations = [organization(O1), organization(O2)];
const users = [user(U1), user(U2)];
const members = [
  member(O1, U1, "owner", "2026-03-18T08:00:00.000Z"),
  member(O1, U2, "admin", "2026-03-18T09:00:00.000Z"),
  member(O2, U1, "member", "2026-03-18T09:30:00.000Z"),
];
const seeds = { organizations, users, members, now: NOW };

describe("deriveMembershipDomainOverview", () => {
  it("returns a zero-filled snapshot when the membership stores are empty", () => {
    expect(deriveMembershipDomainOverview({ organizations: [], users: [], members: [], now: NOW })).toEqual({
      counts: {
        total_memberships: 0,
        total_organizations: 0,
        total_users: 0,
        average_memberships_per_user: 0,
      },
      by_role: MEMBER_ROLES.map((role) => ({ role, members: 0 })),
      by_organization: [],
      recent_memberships: [],
      newest_membership_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveMembershipDomainOverview(seeds);
    const stats = deriveMembershipStats(seeds);
    const feed = deriveMembershipFeed(seeds, {
      limit: DEFAULT_MEMBERSHIP_DOMAIN_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_memberships: stats.total_memberships,
      total_organizations: stats.total_organizations,
      total_users: stats.total_users,
      average_memberships_per_user: stats.average_memberships_per_user,
    });
    expect(overview.counts.total_memberships).toBe(3);
    expect(overview.counts.average_memberships_per_user).toBe(1.5);
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.recent_memberships).toEqual(feed.items);
    expect(overview.newest_membership_at).toBe(stats.newest_membership_at);
    expect(overview.newest_membership_at).toBe("2026-03-18T09:30:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (joined_at, org_id, user_id) tie-break.
    expect(overview.recent_memberships?.map((item) => item.user_id)).toEqual([U1, U2, U1]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveMembershipDomainOverview(seeds);
    const limited = deriveMembershipDomainOverview(seeds, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_organization).toEqual(whole.by_organization);
    expect(limited.newest_membership_at).toBe(whole.newest_membership_at);
    expect(limited.recent_memberships).toEqual(whole.recent_memberships?.slice(0, 1));
    expect(limited.recent_memberships?.map((item) => item.user_id)).toEqual([U1]);
  });

  it("applies org and role scopes to both projections", () => {
    const byOrg = deriveMembershipDomainOverview(seeds, { orgId: O1 });
    expect(byOrg.counts.total_memberships).toBe(2);
    expect(byOrg.counts.total_organizations).toBe(1);
    expect(byOrg.recent_memberships?.every((item) => item.org_id === O1)).toBe(true);

    const byRole = deriveMembershipDomainOverview(seeds, { role: "owner" });
    expect(byRole.counts.total_memberships).toBe(1);
    expect(byRole.recent_memberships?.every((item) => item.role === "owner")).toBe(true);
    expect(byRole.newest_membership_at).toBe("2026-03-18T08:00:00.000Z");
  });

  it("zero-fills an unknown-but-valid org scope instead of raising a 404", () => {
    const empty = deriveMembershipDomainOverview(seeds, { orgId: UNKNOWN });
    expect(empty.counts.total_memberships).toBe(0);
    expect(empty.counts.total_organizations).toBe(0);
    expect(empty.recent_memberships).toEqual([]);
    expect(empty.newest_membership_at).toBeNull();
  });
});

describe("validateMembershipDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateMembershipDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateMembershipDomainOverviewArgs({ orgId: O1, role: "admin", recentLimit: 50 }),
    ).not.toThrow();
  });

  it.each([
    { orgId: "not-a-uuid", field: "org_id" },
    { role: "superuser" as never, field: "role" },
  ])("rejects an invalid scope with the shared 422 envelope ($field)", ({ field, ...options }) => {
    try {
      validateMembershipDomainOverviewArgs(options);
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateMembershipDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("membershipDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(membershipDomainOverviewQueryParams()).toEqual({
      org_id: undefined,
      role: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the scopes and page bound", () => {
    expect(
      membershipDomainOverviewQueryParams({ orgId: O1, role: "admin", recentLimit: 2 }),
    ).toEqual({ org_id: O1, role: "admin", recent_limit: 2 });
  });
});
