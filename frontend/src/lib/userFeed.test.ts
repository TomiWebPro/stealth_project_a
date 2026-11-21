import { describe, expect, it } from "vitest";

import {
  deriveUserFeed,
  userFeedQueryParams,
  validateUserFeedArgs,
} from "./userFeed";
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

describe("deriveUserFeed", () => {
  it("returns an empty feed for an empty auth store", () => {
    expect(deriveUserFeed([], [], [], NOW)).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });

  it("projects accounts newest-first with a descending id tie-break and null avatars", () => {
    const feed = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW);
    expect(feed.generated_at).toBe(NOW);
    expect(feed.total).toBe(3);
    expect(feed.items?.map((item) => item.user_id)).toEqual([U3, U2, U1]);
    expect(feed.items?.map((item) => item.membership_count)).toEqual([2, 1, 1]);
    expect(feed.items?.find((item) => item.user_id === U2)).toMatchObject({
      email: "b@studio.local",
      display_name: "B",
      avatar_url: "https://picsum.photos/seed/b/64/64",
      created_at: "2026-03-18T10:30:00.000Z",
    });
    // Users without an avatar emit `null`, matching the backend wire shape.
    expect(feed.items?.find((item) => item.user_id === U1)?.avatar_url).toBeNull();
  });

  it("skips memberships whose organization is unknown to the auth store", () => {
    const feed = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW);
    // U1 has one in-scope membership (O1); the orphan (MISSING) is not counted.
    expect(feed.items?.find((item) => item.user_id === U1)?.membership_count).toBe(1);
  });

  it("narrows only membership counts by org, keeping the account list and total global", () => {
    const scoped = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, { orgId: O1 });
    expect(scoped.total).toBe(3);
    expect(scoped.items?.map((item) => item.user_id)).toEqual([U3, U2, U1]);
    expect(scoped.items?.map((item) => item.membership_count)).toEqual([1, 1, 1]);
  });

  it("zero-fills membership counts for an unknown-but-valid org scope", () => {
    const scoped = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, { orgId: MISSING });
    expect(scoped.total).toBe(3);
    expect(scoped.items?.map((item) => item.membership_count)).toEqual([0, 0, 0]);
  });

  it("bounds the page but counts the whole feed before paging", () => {
    const feed = deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, { limit: 2 });
    expect(feed.total).toBe(3);
    expect(feed.items?.map((item) => item.user_id)).toEqual([U3, U2]);
    expect(deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW, { limit: 50 }).items).toHaveLength(3);
  });

  it("is deterministic regardless of input order", () => {
    expect(
      deriveUserFeed(
        [...USERS].reverse(),
        [...ORGANIZATIONS].reverse(),
        [...MEMBERS].reverse(),
        NOW,
      ),
    ).toEqual(deriveUserFeed(USERS, ORGANIZATIONS, MEMBERS, NOW));
  });
});

describe("validateUserFeedArgs", () => {
  it("accepts no scope, a well-formed org id and in-range limits", () => {
    expect(() => validateUserFeedArgs()).not.toThrow();
    expect(() => validateUserFeedArgs({ orgId: O1 })).not.toThrow();
    expect(() => validateUserFeedArgs({ limit: 1 })).not.toThrow();
    expect(() => validateUserFeedArgs({ limit: 200 })).not.toThrow();
  });

  it("rejects a malformed org id with the shared 422 envelope", () => {
    expect(() => validateUserFeedArgs({ orgId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });

  it.each([0, 201, 1.5, -1])("rejects an out-of-range limit %s", (limit) => {
    expect(() => validateUserFeedArgs({ limit })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });
});

describe("userFeedQueryParams", () => {
  it("maps the optional org scope and page bound to the live query string", () => {
    expect(userFeedQueryParams()).toEqual({ org_id: undefined, limit: undefined });
    expect(userFeedQueryParams({ orgId: O1, limit: 1 })).toEqual({ org_id: O1, limit: 1 });
  });
});
