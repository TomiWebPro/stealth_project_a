import { describe, expect, it } from "vitest";

import {
  deriveUserStats,
  userStatsQueryParams,
  validateUserStatsArgs,
} from "./userStats";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User } from "./types";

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

const USERS: readonly User[] = [
  { id: U1, email: "a@studio.local", display_name: "A", created_at: "2026-03-01T00:00:00.000Z" },
  {
    id: U2,
    email: "b@studio.local",
    display_name: "B",
    avatar_url: "https://picsum.photos/seed/b/64/64",
    created_at: "2026-03-18T10:30:00.000Z",
  },
  { id: U3, email: "c@studio.local", display_name: "C", created_at: "2026-03-18T10:30:00.000Z" },
];

function member(
  orgId: string,
  userId: string,
  role: OrganizationMemberRecord["role"],
): OrganizationMemberRecord {
  return {
    org_id: orgId,
    user_id: userId,
    email: `${userId}@studio.local`,
    display_name: userId,
    role,
    joined_at: NOW,
  };
}

const MEMBERS: readonly OrganizationMemberRecord[] = [
  member(O1, U1, "owner"),
  member(O1, U2, "admin"),
  member(O1, U3, "member"),
  member(O2, U3, "member"),
  // Orphan: its organization is absent, so it must never contribute.
  member(MISSING, U1, "viewer"),
];

const seeds = { users: USERS, organizations: ORGANIZATIONS, members: MEMBERS, now: NOW };

describe("deriveUserStats", () => {
  it("returns a zero-filled snapshot for an empty auth store", () => {
    expect(deriveUserStats({ users: [], organizations: [], members: [], now: NOW })).toEqual({
      total_users: 0,
      with_avatar: 0,
      total_memberships: 0,
      by_role: [
        { role: "owner", members: 0 },
        { role: "admin", members: 0 },
        { role: "member", members: 0 },
        { role: "viewer", members: 0 },
      ],
      by_organization: [],
      average_memberships_per_user: 0,
      newest_user_at: null,
      generated_at: NOW,
    });
  });

  it("derives global identity metrics, zero-filled breakdowns and a 3-decimal average", () => {
    const stats = deriveUserStats(seeds);
    expect(stats.generated_at).toBe(NOW);
    expect(stats.total_users).toBe(3);
    expect(stats.with_avatar).toBe(1);
    expect(stats.total_memberships).toBe(4); // the orphan membership is skipped
    expect(stats.average_memberships_per_user).toBe(1.333);
    // Newest recency is shared by U2/U3 and breaks ties by descending user id.
    expect(stats.newest_user_at).toBe("2026-03-18T10:30:00.000Z");
    expect(stats.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 2 },
      { role: "viewer", members: 0 },
    ]);
    expect(stats.by_organization).toEqual([
      { org_id: O1, members: 3 },
      { org_id: O2, members: 1 },
    ]);
  });

  it("orders by_organization by descending count then org id", () => {
    const tied = deriveUserStats({
      ...seeds,
      members: [member(O2, U1, "owner"), member(O1, U1, "owner")],
    });
    expect(tied.by_organization).toEqual([
      { org_id: O1, members: 1 },
      { org_id: O2, members: 1 },
    ]);
  });

  it("narrows only memberships by org, keeping user identity metrics global", () => {
    const scoped = deriveUserStats(seeds, { orgId: O1 });
    expect(scoped).toMatchObject({
      total_users: 3,
      with_avatar: 1,
      total_memberships: 3,
      average_memberships_per_user: 1,
    });
    expect(scoped.by_role).toEqual([
      { role: "owner", members: 1 },
      { role: "admin", members: 1 },
      { role: "member", members: 1 },
      { role: "viewer", members: 0 },
    ]);
    expect(scoped.by_organization).toEqual([{ org_id: O1, members: 3 }]);
  });

  it("zero-fills membership breakdowns for an unknown-but-valid org scope", () => {
    expect(deriveUserStats(seeds, { orgId: MISSING })).toEqual({
      total_users: 3,
      with_avatar: 1,
      total_memberships: 0,
      by_role: [
        { role: "owner", members: 0 },
        { role: "admin", members: 0 },
        { role: "member", members: 0 },
        { role: "viewer", members: 0 },
      ],
      by_organization: [],
      average_memberships_per_user: 0,
      newest_user_at: "2026-03-18T10:30:00.000Z",
      generated_at: NOW,
    });
  });

  it("is deterministic regardless of input order", () => {
    expect(
      deriveUserStats({
        ...seeds,
        users: [...USERS].reverse(),
        members: [...MEMBERS].reverse(),
      }),
    ).toEqual(deriveUserStats(seeds));
  });
});

describe("validateUserStatsArgs", () => {
  it("accepts no scope and a well-formed org id", () => {
    expect(() => validateUserStatsArgs()).not.toThrow();
    expect(() => validateUserStatsArgs({ orgId: O1 })).not.toThrow();
  });

  it("rejects a malformed org id with the shared 422 envelope", () => {
    expect(() => validateUserStatsArgs({ orgId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });
});

describe("userStatsQueryParams", () => {
  it("maps the optional org scope to the live query string", () => {
    expect(userStatsQueryParams()).toEqual({ org_id: undefined });
    expect(userStatsQueryParams({ orgId: O1 })).toEqual({ org_id: O1 });
  });
});
