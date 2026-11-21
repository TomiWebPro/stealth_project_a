import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { OrganizationMemberRecord } from "./organizationStats";
import {
  deriveMembershipStats,
  membershipStatsQueryParams,
  validateMembershipStatsArgs,
} from "./membershipStats";
import type { Organization } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const O1 = "0b5c1e2a-1000-4000-8000-000000000001";
const O2 = "0b5c1e2a-1000-4000-8000-000000000002";
const U1 = "0b5c1e2a-0000-4000-8000-0000000000aa";
const U2 = "0b5c1e2a-0000-4000-8000-0000000000bb";
const U3 = "0b5c1e2a-0000-4000-8000-0000000000cc";
const MISSING = "00000000-0000-4000-8000-000000000000";

const ORGANIZATIONS: readonly Organization[] = [
  { id: O1, name: "Studio Northlight", slug: "studio-northlight", created_at: NOW },
  { id: O2, name: "Second Studio", slug: "second-studio", created_at: NOW },
];

function member(
  orgId: string,
  userId: string,
  role: OrganizationMemberRecord["role"],
  joinedAt: string = NOW,
): OrganizationMemberRecord {
  return {
    org_id: orgId,
    user_id: userId,
    email: `${userId}@studio.local`,
    display_name: userId,
    role,
    joined_at: joinedAt,
  };
}

const MEMBERS: readonly OrganizationMemberRecord[] = [
  member(O1, U1, "owner", "2026-03-01T00:00:00.000Z"),
  member(O1, U2, "admin", "2026-03-17T00:00:00.000Z"),
  member(O1, U3, "member", "2026-03-18T00:00:00.000Z"),
  member(O2, U3, "member"),
  // U2 joins a second org so the distinct-user total stays smaller than the
  // membership total (average > 1).
  member(O2, U2, "viewer"),
  // Orphan: its organization is absent, so it must never contribute.
  member(MISSING, U1, "viewer"),
];

const seeds = { organizations: ORGANIZATIONS, members: MEMBERS, now: NOW };

describe("deriveMembershipStats", () => {
  it("returns a zero-filled snapshot for an empty auth store", () => {
    expect(deriveMembershipStats({ organizations: [], members: [], now: NOW })).toEqual({
      total_memberships: 0,
      total_organizations: 0,
      total_users: 0,
      by_role: [
        { role: "owner", members: 0 },
        { role: "admin", members: 0 },
        { role: "member", members: 0 },
        { role: "viewer", members: 0 },
      ],
      by_organization: [],
      average_memberships_per_user: 0,
      newest_membership_at: null,
      generated_at: NOW,
    });
  });

  it("derives zero-filled breakdowns, distinct in-scope users and a 3-decimal average", () => {
    const stats = deriveMembershipStats(seeds);
    expect(stats.generated_at).toBe(NOW);
    expect(stats.total_organizations).toBe(2);
    expect(stats.total_memberships).toBe(5); // orphan skipped
    expect(stats.total_users).toBe(3); // U1, U2, U3 (distinct across orgs)
    expect(stats.average_memberships_per_user).toBe(1.667);
    expect(stats.newest_membership_at).toBe(NOW);
    expect(stats.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 2 },
      { role: "viewer", members: 1 },
    ]);
    // O1 has 3, O2 has 2 — descending count.
    expect(stats.by_organization).toEqual([
      { org_id: O1, members: 3 },
      { org_id: O2, members: 2 },
    ]);
    expect(stats.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
    expect(stats.by_organization?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
  });

  it("narrows both breakdowns and identity totals by org, zero-filling an unknown org", () => {
    const scoped = deriveMembershipStats(seeds, { orgId: O1 });
    expect(scoped.total_organizations).toBe(1);
    expect(scoped.total_memberships).toBe(3);
    expect(scoped.total_users).toBe(3);
    expect(scoped.by_organization).toEqual([{ org_id: O1, members: 3 }]);
    expect(scoped.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 1 },
      { role: "viewer", members: 0 },
    ]);

    const unknown = deriveMembershipStats(seeds, { orgId: MISSING });
    expect(unknown).toMatchObject({
      total_memberships: 0,
      total_organizations: 0,
      total_users: 0,
      by_organization: [],
      average_memberships_per_user: 0,
      newest_membership_at: null,
    });
    expect(unknown.by_role?.every((bucket) => bucket.members === 0)).toBe(true);
  });

  it("filters by role before aggregation while keeping role buckets zero-filled", () => {
    const stats = deriveMembershipStats(seeds, { role: "member" });
    expect(stats.total_memberships).toBe(2);
    expect(stats.total_users).toBe(1); // U3 in both orgs
    expect(stats.average_memberships_per_user).toBe(2);
    expect(stats.by_role).toEqual([
      { role: "owner", members: 0 },
      { role: "admin", members: 0 },
      { role: "member", members: 2 },
      { role: "viewer", members: 0 },
    ]);
    expect(stats.by_organization).toEqual([
      { org_id: O1, members: 1 },
      { org_id: O2, members: 1 },
    ]);
  });

  it("breaks per-organization ties by ascending org id", () => {
    const stats = deriveMembershipStats(seeds, { role: "member" });
    expect(stats.by_organization?.map((row) => row.org_id)).toEqual([O1, O2]);
  });
});

describe("validateMembershipStatsArgs", () => {
  it("accepts empty options and well-formed scopes", () => {
    expect(() => validateMembershipStatsArgs()).not.toThrow();
    expect(() => validateMembershipStatsArgs({ orgId: O1, role: "owner" })).not.toThrow();
  });

  it("rejects a malformed org id with the shared 422 envelope", () => {
    expect(() => validateMembershipStatsArgs({ orgId: "not-a-uuid" })).toThrowError(ApiError);
    try {
      validateMembershipStatsArgs({ orgId: "not-a-uuid" });
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "org_id" }],
      });
    }
  });

  it("rejects an invalid role with the shared 422 envelope", () => {
    expect(() =>
      validateMembershipStatsArgs({ role: "root" as unknown as "owner" }),
    ).toThrowError(ApiError);
  });
});

describe("membershipStatsQueryParams", () => {
  it("maps the optional scopes to the live query string", () => {
    expect(membershipStatsQueryParams()).toEqual({ org_id: undefined, role: undefined });
    expect(membershipStatsQueryParams({ orgId: O1, role: "admin" })).toEqual({
      org_id: O1,
      role: "admin",
    });
  });
});
