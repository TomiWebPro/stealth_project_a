import { describe, expect, it } from "vitest";

import {
  deriveMembershipFeed,
  membershipFeedQueryParams,
  validateMembershipFeedArgs,
} from "./membershipFeed";
import type { MembershipFeedSeeds } from "./membershipFeed";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const O1 = "0b5c1e2a-1000-4000-8000-000000000001";
const O2 = "0b5c1e2a-1000-4000-8000-000000000002";
const U1 = "0b5c1e2a-0000-4000-8000-0000000000aa";
const U2 = "0b5c1e2a-0000-4000-8000-0000000000bb";
const U3 = "0b5c1e2a-0000-4000-8000-0000000000cc";

const ORGANIZATIONS: readonly Organization[] = [
  { id: O1, name: "Studio Northlight", slug: "studio-northlight", created_at: "2026-03-01T08:00:00.000Z" },
  { id: O2, name: "Second Studio", slug: "second-studio", created_at: "2026-03-12T08:00:00.000Z" },
];

const USERS: readonly User[] = [
  { id: U1, email: "one@studio.local", display_name: "User One", avatar_url: "https://picsum.photos/seed/one/64/64", created_at: NOW },
  { id: U2, email: "two@studio.local", display_name: "User Two", created_at: NOW },
];

function member(
  orgId: string,
  userId: string,
  role: OrganizationMemberRecord["role"],
  joinedAt: string,
): OrganizationMemberRecord {
  return {
    org_id: orgId,
    user_id: userId,
    email: `user-${userId}@studio.local`,
    display_name: `User ${userId}`,
    role,
    joined_at: joinedAt,
  };
}

const MEMBERS: readonly OrganizationMemberRecord[] = [
  member(O1, U1, "owner", "2026-01-01T00:00:00.000Z"),
  member(O2, U2, "admin", "2026-03-10T00:00:00.000Z"),
  member(O1, U3, "member", "2026-03-15T00:00:00.000Z"),
  // Membership of an unknown user — kept with a null avatar fallback.
  member(O2, "0b5c1e2a-0000-4000-8000-0000000000dd", "viewer", "2026-02-01T00:00:00.000Z"),
];

const SEEDS: MembershipFeedSeeds = { organizations: ORGANIZATIONS, users: USERS, members: MEMBERS, now: NOW };

describe("deriveMembershipFeed", () => {
  it("returns an empty feed when there are no memberships", () => {
    expect(deriveMembershipFeed({ ...SEEDS, members: [] })).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });

  it("orders newest-first with deterministic id tie-breaks and joins org/avatar identity", () => {
    const feed = deriveMembershipFeed(SEEDS);

    expect(feed.total).toBe(4);
    expect(feed.generated_at).toBe(NOW);
    expect(feed.items?.map((item) => item.user_id)).toEqual([
      U3,
      U2,
      "0b5c1e2a-0000-4000-8000-0000000000dd",
      U1,
    ]);
    const newest = feed.items?.[0];
    expect(newest).toMatchObject({
      org_id: O1,
      org_name: "Studio Northlight",
      org_slug: "studio-northlight",
      user_id: U3,
      role: "member",
      avatar_url: null,
    });
    const withAvatar = feed.items?.find((item) => item.user_id === U1);
    expect(withAvatar?.avatar_url).toBe("https://picsum.photos/seed/one/64/64");
  });

  it("breaks joined-at ties by descending org id then user id", () => {
    const tied: readonly OrganizationMemberRecord[] = [
      member(O1, U1, "member", NOW),
      member(O2, U2, "member", NOW),
      member(O1, U2, "member", NOW),
    ];
    expect(
      deriveMembershipFeed({ ...SEEDS, members: tied }).items?.map((item) => `${item.org_id}:${item.user_id}`),
    ).toEqual([`${O2}:${U2}`, `${O1}:${U2}`, `${O1}:${U1}`]);
  });

  it("uses stable fallbacks for a membership whose organization is missing", () => {
    const orphan = member("00000000-0000-4000-8000-000000000000", U1, "member", NOW);
    expect(deriveMembershipFeed({ ...SEEDS, members: [orphan] }).items?.[0]).toMatchObject({
      org_name: "Unknown organization",
      org_slug: "unknown",
    });
  });

  it("scopes by organization and by canonical role", () => {
    expect(deriveMembershipFeed(SEEDS, { orgId: O1 }).items?.every((item) => item.org_id === O1)).toBe(true);
    expect(deriveMembershipFeed(SEEDS, { orgId: O1 }).total).toBe(2);
    expect(deriveMembershipFeed(SEEDS, { role: "admin" }).items?.map((item) => item.user_id)).toEqual([U2]);
    // An unknown-but-valid org yields an empty page, never an error.
    expect(deriveMembershipFeed(SEEDS, { orgId: "00000000-0000-4000-8000-000000000000" })).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });

  it("counts the whole scope before the limit page", () => {
    const paged = deriveMembershipFeed(SEEDS, { limit: 2 });
    expect(paged.total).toBe(4);
    expect(paged.items).toHaveLength(2);
    expect(paged.items?.[0]?.user_id).toBe(U3);
  });
});

describe("membership feed query helpers", () => {
  it("mirrors router validation for org id, role and limit", () => {
    expect(() => validateMembershipFeedArgs()).not.toThrow();
    expect(() => validateMembershipFeedArgs({ orgId: O1, role: "owner", limit: 200 })).not.toThrow();
    for (const bad of [
      { orgId: "not-a-uuid" },
      { role: "superuser" as never },
      { limit: 0 },
      { limit: 201 },
      { limit: 1.5 },
    ]) {
      try {
        validateMembershipFeedArgs(bad);
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    }
  });

  it("maps scopes and the page bound onto the live query string", () => {
    expect(membershipFeedQueryParams()).toEqual({ org_id: undefined, role: undefined, limit: undefined });
    expect(membershipFeedQueryParams({ orgId: O1, role: "admin", limit: 5 })).toEqual({
      org_id: O1,
      role: "admin",
      limit: 5,
    });
  });
});
