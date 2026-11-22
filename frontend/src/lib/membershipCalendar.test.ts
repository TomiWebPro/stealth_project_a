import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { OrganizationMemberRecord } from "./organizationStats";
import {
  DEFAULT_CALENDAR_LIMIT,
  MAX_CALENDAR_LIMIT,
  deriveMembershipCalendar,
  membershipCalendarQueryParams,
  validateMembershipCalendarArgs,
} from "./membershipCalendar";
import type { Organization, User } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const O1 = "0b5c1e2a-1000-4000-8000-000000000001";
const O2 = "0b5c1e2a-1000-4000-8000-000000000002";
const U1 = "0b5c1e2a-0000-4000-8000-0000000000aa";
const U2 = "0b5c1e2a-0000-4000-8000-0000000000bb";
const U3 = "0b5c1e2a-0000-4000-8000-0000000000cc";
const MISSING = "00000000-0000-4000-8000-000000000000";
const UNKNOWN_ORG = "11111111-1111-4111-8111-111111111111";

const ORGANIZATIONS: readonly Organization[] = [
  { id: O1, name: "Studio Northlight", slug: "studio-northlight", created_at: NOW },
  { id: O2, name: "Second Studio", slug: "second-studio", created_at: NOW },
];
const USERS: readonly User[] = [];

function member(
  orgId: string,
  userId: string,
  role: OrganizationMemberRecord["role"],
  joinedAt: string,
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
  member(O1, U1, "owner", "2026-03-01T08:12:00.000Z"),
  member(O1, U2, "admin", "2026-03-17T09:00:00.000Z"),
  member(O1, U3, "member", "2026-03-17T15:30:00.000Z"),
  member(O2, U3, "member", "2026-03-18T06:00:00.000Z"),
  member(O2, U2, "viewer", "2026-03-18T07:00:00.000Z"),
  // A missing organization keeps the link with an "Unknown organization"
  // fallback (matching the authoritative membership feed), so it contributes.
  member(MISSING, U1, "viewer", "2026-03-19T00:00:00.000Z"),
];

const seeds = { organizations: ORGANIZATIONS, users: USERS, members: MEMBERS, now: NOW };

describe("deriveMembershipCalendar", () => {
  it("returns a zero-filled calendar for an empty auth store", () => {
    expect(
      deriveMembershipCalendar({ organizations: [], users: [], members: [], now: NOW }),
    ).toEqual({
      days: [],
      total: 0,
      total_memberships: 0,
      by_role: [
        { role: "owner", members: 0 },
        { role: "admin", members: 0 },
        { role: "member", members: 0 },
        { role: "viewer", members: 0 },
      ],
      newest_membership_at: null,
      generated_at: NOW,
    });
  });

  it("buckets memberships by UTC day with zero-filled per-day/whole-scope role breakdowns", () => {
    const calendar = deriveMembershipCalendar(seeds);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.total_memberships).toBe(MEMBERS.length);
    expect(calendar.total).toBe(4);
    expect((calendar.days ?? []).map((day) => day.date)).toEqual([
      "2026-03-19",
      "2026-03-18",
      "2026-03-17",
      "2026-03-01",
    ]);
    expect((calendar.days ?? []).map((day) => day.count)).toEqual([1, 2, 2, 1]);
    for (const day of calendar.days ?? []) {
      expect(day.by_role ?? []).toHaveLength(4);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.members, 0)).toBe(day.count);
    }
    expect(calendar.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      calendar.total_memberships,
    );
    expect(calendar.newest_membership_at).toBe("2026-03-19T00:00:00.000Z");
  });

  it("narrows the calendar by org/role and zero-fills an unknown-but-valid org", () => {
    const scoped = deriveMembershipCalendar(seeds, { orgId: O1 });
    expect(scoped.total_memberships).toBe(3);
    expect(scoped.total).toBe(2);
    expect(scoped.by_role?.find((bucket) => bucket.role === "owner")?.members).toBe(1);

    const filtered = deriveMembershipCalendar(seeds, { role: "member" });
    expect(filtered.total_memberships).toBe(2);
    expect(filtered.by_role?.find((bucket) => bucket.role === "member")?.members).toBe(2);

    const unknown = deriveMembershipCalendar(seeds, { orgId: UNKNOWN_ORG });
    expect(unknown).toMatchObject({
      days: [],
      total: 0,
      total_memberships: 0,
      newest_membership_at: null,
      generated_at: NOW,
    });
    expect(unknown.by_role?.every((bucket) => bucket.members === 0)).toBe(true);
  });

  it("bounds only the day page while whole-scope totals stay intact", () => {
    const limited = deriveMembershipCalendar(seeds, { limit: 1 });
    expect(limited.days ?? []).toHaveLength(1);
    expect(limited.days?.[0]?.date).toBe("2026-03-19");
    expect(limited.total).toBe(4);
    expect(limited.total_memberships).toBe(MEMBERS.length);
    expect(limited.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(MEMBERS.length);
  });
});

describe("validateMembershipCalendarArgs", () => {
  it("accepts no options and well-formed scopes", () => {
    expect(() => validateMembershipCalendarArgs()).not.toThrow();
    expect(() =>
      validateMembershipCalendarArgs({ orgId: O1, role: "owner", limit: MAX_CALENDAR_LIMIT }),
    ).not.toThrow();
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
    expect(MAX_CALENDAR_LIMIT).toBe(365);
  });

  it.each([
    { orgId: "not-a-uuid" },
    { role: "superuser" as never },
    { limit: 0 },
    { limit: 366 },
    { limit: 1.5 },
  ])("rejects invalid options %o with a normalized 422", (options) => {
    expect(() => validateMembershipCalendarArgs(options)).toThrowError(ApiError);
    try {
      validateMembershipCalendarArgs(options);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("membershipCalendarQueryParams", () => {
  it("maps options onto the live request query string", () => {
    expect(membershipCalendarQueryParams()).toEqual({
      org_id: undefined,
      role: undefined,
      limit: undefined,
    });
    expect(membershipCalendarQueryParams({ orgId: O1, role: "admin", limit: 7 })).toEqual({
      org_id: O1,
      role: "admin",
      limit: 7,
    });
  });
});
