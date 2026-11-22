import { describe, expect, it } from "vitest";

import type { OrganizationMemberRecord } from "./organizationStats";
import type { Organization, Project } from "./types";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveOrganizationCalendar,
  organizationCalendarQueryParams,
  validateOrganizationCalendarArgs,
} from "./organizationCalendar";

const NOW = "2026-11-20T12:00:00Z";
const O1 = "0b5c1e2a-1000-4000-8000-000000000001";
const O2 = "0b5c1e2a-1000-4000-8000-000000000002";
const O3 = "0b5c1e2a-1000-4000-8000-000000000003";

function org(id: string, name: string, createdAt: string): Organization {
  return { id, name, slug: name.toLowerCase(), created_at: createdAt };
}

function member(orgId: string, userId: string): OrganizationMemberRecord {
  return {
    org_id: orgId,
    user_id: userId,
    email: `${userId}@studio.local`,
    display_name: userId,
    role: "member",
    joined_at: "2026-11-01T00:00:00Z",
  };
}

const ORGANIZATIONS: readonly Organization[] = [
  org(O1, "Alpha", "2026-11-20T12:00:00Z"),
  org(O2, "Beta", "2026-11-19T09:00:00Z"),
  org(O3, "Gamma", "2026-11-18T11:00:00Z"),
];
// Alpha has two members (active), Beta has none (empty), Gamma has one (active).
const MEMBERS: readonly OrganizationMemberRecord[] = [
  member(O1, "user-1"),
  member(O1, "user-2"),
  member(O3, "user-3"),
];
const PROJECTS: readonly Project[] = [
  {
    id: "0b5c1e2a-2000-4000-8000-000000000001",
    org_id: O1,
    name: "Film",
    created_by: "user-1",
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
  },
];

describe("deriveOrganizationCalendar", () => {
  it("returns a zero-filled calendar when no organizations are in scope", () => {
    expect(deriveOrganizationCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_organizations: 0,
      by_activity: [
        { activity: "active", organizations: 0 },
        { activity: "empty", organizations: 0 },
      ],
      newest_organization_at: null,
      generated_at: NOW,
    });
  });

  it("buckets organizations into newest-first UTC days with zero-filled per-day activity", () => {
    const calendar = deriveOrganizationCalendar(ORGANIZATIONS, MEMBERS, PROJECTS, NOW);

    expect(calendar.total).toBe(3);
    expect(calendar.total_organizations).toBe(3);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_organization_at).toBe("2026-11-20T12:00:00Z");
    expect(calendar.by_activity).toEqual([
      { activity: "active", organizations: 2 },
      { activity: "empty", organizations: 1 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-11-20",
        count: 1,
        by_activity: [
          { activity: "active", organizations: 1 },
          { activity: "empty", organizations: 0 },
        ],
      },
      {
        date: "2026-11-19",
        count: 1,
        by_activity: [
          { activity: "active", organizations: 0 },
          { activity: "empty", organizations: 1 },
        ],
      },
      {
        date: "2026-11-18",
        count: 1,
        by_activity: [
          { activity: "active", organizations: 1 },
          { activity: "empty", organizations: 0 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(
      deriveOrganizationCalendar(
        [...ORGANIZATIONS].reverse(),
        [...MEMBERS].reverse(),
        [...PROJECTS].reverse(),
        NOW,
      ),
    ).toEqual(calendar);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveOrganizationCalendar(ORGANIZATIONS, MEMBERS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-11-20"]);
    expect(limited.total).toBe(3);
    expect(limited.total_organizations).toBe(3);
    expect(limited.newest_organization_at).toBe("2026-11-20T12:00:00Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("reports the newest organization creation time as recency", () => {
    const calendar = deriveOrganizationCalendar(
      [
        org(O1, "Alpha", "2026-11-05T08:00:00Z"),
        org(O2, "Beta", "2026-11-21T23:59:59Z"),
      ],
      [],
      [],
      NOW,
    );
    expect(calendar.newest_organization_at).toBe("2026-11-21T23:59:59Z");
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-11-21", "2026-11-05"]);
  });

  it("maps options to the live query string", () => {
    expect(organizationCalendarQueryParams()).toEqual({ limit: undefined });
    expect(organizationCalendarQueryParams({ limit: 7 })).toEqual({ limit: 7 });
  });
});

describe("validateOrganizationCalendarArgs", () => {
  it("accepts valid bounds", () => {
    expect(() => validateOrganizationCalendarArgs()).not.toThrow();
    expect(() => validateOrganizationCalendarArgs({ limit: 1 })).not.toThrow();
    expect(() => validateOrganizationCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it.each([{ limit: 0 }, { limit: 366 }, { limit: 1.5 }])(
    "throws a 422 for an invalid limit %j",
    (options) => {
      try {
        validateOrganizationCalendarArgs(options);
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
        expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe("limit");
      }
    },
  );
});
