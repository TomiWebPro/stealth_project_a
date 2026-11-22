import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, User } from "./types";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveUserCalendar,
  userCalendarQueryParams,
  USER_AVATARS,
  validateUserCalendarArgs,
} from "./userCalendar";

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

const ZERO_AVATARS = [
  { avatar: "with_avatar", users: 0 },
  { avatar: "without_avatar", users: 0 },
];

describe("deriveUserCalendar", () => {
  it("returns a zero-filled calendar for an empty auth store", () => {
    expect(deriveUserCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_users: 0,
      total_memberships: 0,
      with_avatar: 0,
      by_avatar: ZERO_AVATARS,
      newest_user_at: null,
      generated_at: NOW,
    });
  });

  it("buckets accounts by UTC day with zero-filled avatar coverage, newest-first", () => {
    expect(deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW)).toEqual({
      days: [
        {
          date: "2026-03-18",
          count: 2,
          by_avatar: [
            { avatar: "with_avatar", users: 1 },
            { avatar: "without_avatar", users: 1 },
          ],
        },
        {
          date: "2026-03-01",
          count: 1,
          by_avatar: [
            { avatar: "with_avatar", users: 0 },
            { avatar: "without_avatar", users: 1 },
          ],
        },
      ],
      total: 2,
      total_users: 3,
      total_memberships: 4,
      with_avatar: 1,
      by_avatar: [
        { avatar: "with_avatar", users: 1 },
        { avatar: "without_avatar", users: 2 },
      ],
      newest_user_at: "2026-03-18T10:30:00.000Z",
      generated_at: NOW,
    });
  });

  it("keeps account identity metrics global while an org scope narrows only memberships", () => {
    const scoped = deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW, { orgId: O2 });
    expect(scoped.total_users).toBe(3);
    expect(scoped.with_avatar).toBe(1);
    expect(scoped.total_memberships).toBe(1);
    expect(scoped.days).toHaveLength(2);
  });

  it("zero-fills membership totals for an unknown but well-formed org", () => {
    const scoped = deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW, { orgId: MISSING });
    expect(scoped.total_memberships).toBe(0);
    expect(scoped.total_users).toBe(3);
  });

  it("bounds the page without changing whole-scope totals", () => {
    const paged = deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW, { limit: 1 });
    expect(paged.days).toEqual([
      {
        date: "2026-03-18",
        count: 2,
        by_avatar: [
          { avatar: "with_avatar", users: 1 },
          { avatar: "without_avatar", users: 1 },
        ],
      },
    ]);
    expect(paged.total).toBe(2);
    expect(paged.total_users).toBe(3);
    expect(paged.by_avatar).toEqual([
      { avatar: "with_avatar", users: 1 },
      { avatar: "without_avatar", users: 2 },
    ]);
  });

  it("is deterministic across calls and matches the canonical avatar order", () => {
    expect(USER_AVATARS).toEqual(["with_avatar", "without_avatar"]);
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
    expect(deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW)).toEqual(
      deriveUserCalendar(USERS, ORGANIZATIONS, MEMBERS, NOW),
    );
  });
});

describe("userCalendarQueryParams", () => {
  it("forwards the org scope and page bound", () => {
    expect(userCalendarQueryParams({ orgId: O1, limit: 7 })).toEqual({
      org_id: O1,
      limit: 7,
    });
  });

  it("leaves both params undefined when unscoped", () => {
    expect(userCalendarQueryParams()).toEqual({ org_id: undefined, limit: undefined });
  });
});

describe("validateUserCalendarArgs", () => {
  it("accepts an absent scope, a valid org id and bounded limits", () => {
    expect(() => validateUserCalendarArgs()).not.toThrow();
    expect(() => validateUserCalendarArgs({ orgId: O1 })).not.toThrow();
    expect(() => validateUserCalendarArgs({ limit: 1 })).not.toThrow();
    expect(() => validateUserCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("rejects a malformed org id with the shared 422 envelope", () => {
    try {
      validateUserCalendarArgs({ orgId: "not-a-uuid" });
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "org_id" }],
      });
    }
  });

  it("rejects out-of-range and non-integer limits with the shared 422 envelope", () => {
    for (const limit of [0, 366, 1.5]) {
      try {
        validateUserCalendarArgs({ limit });
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toBeInstanceOf(ApiError);
        expect(cause).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "limit" }],
        });
      }
    }
  });
});
