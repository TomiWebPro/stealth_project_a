import { describe, expect, it } from "vitest";

import {
  DEFAULT_CALENDAR_LIMIT,
  deriveProjectCalendar,
  projectCalendarQueryParams,
  validateProjectCalendarArgs,
} from "./projectCalendar";
import type { Organization, Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const ORG1 = "0b5c1e2a-0000-4000-8000-000000000001";
const ORG2 = "0b5c1e2a-0000-4000-8000-000000000002";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";
const P4 = "0b5c1e2a-1000-4000-8000-000000000004";

const ORGANIZATIONS: readonly Organization[] = [
  { id: ORG1, name: "Studio Northlight", slug: "northlight", created_at: NOW },
  { id: ORG2, name: "Second Studio", slug: "second", created_at: NOW },
];

function project(id: string, orgId: string, createdAt: string, archived = false): Project {
  return {
    id,
    org_id: orgId,
    name: `Project ${id.slice(-4)}`,
    description: "A seed project.",
    created_by: "user",
    created_at: createdAt,
    updated_at: createdAt,
    archived,
  };
}

const PROJECTS: readonly Project[] = [
  project(P1, ORG1, "2026-03-18T08:00:00.000Z"),
  project(P2, ORG1, "2026-03-18T11:00:00.000Z", true),
  project(P3, ORG2, "2026-03-19T08:00:00.000Z"),
  project(P4, ORG2, "2026-03-19T15:00:00.000Z"),
];

describe("deriveProjectCalendar", () => {
  it("returns a zero-filled calendar when there are no projects", () => {
    expect(deriveProjectCalendar([], ORGANIZATIONS, NOW)).toEqual({
      days: [],
      total: 0,
      total_projects: 0,
      by_lifecycle: [
        { lifecycle: "active", count: 0 },
        { lifecycle: "archived", count: 0 },
      ],
      newest_project_at: null,
      generated_at: NOW,
    });
  });

  it("buckets projects into newest-first UTC days with zero-filled per-day lifecycles", () => {
    const calendar = deriveProjectCalendar([...PROJECTS].reverse(), ORGANIZATIONS, NOW);

    expect(calendar.total).toBe(2);
    expect(calendar.total_projects).toBe(4);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_project_at).toBe("2026-03-19T15:00:00.000Z");
    expect(calendar.by_lifecycle).toEqual([
      { lifecycle: "active", count: 3 },
      { lifecycle: "archived", count: 1 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-03-19",
        count: 2,
        by_lifecycle: [
          { lifecycle: "active", count: 2 },
          { lifecycle: "archived", count: 0 },
        ],
      },
      {
        date: "2026-03-18",
        count: 2,
        by_lifecycle: [
          { lifecycle: "active", count: 1 },
          { lifecycle: "archived", count: 1 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of the input order.
    expect(deriveProjectCalendar(PROJECTS, ORGANIZATIONS, NOW)).toEqual(calendar);
  });

  it("scopes by organization and yields a zero-filled calendar for an unknown org", () => {
    const scoped = deriveProjectCalendar(PROJECTS, ORGANIZATIONS, NOW, { orgId: ORG1 });
    expect(scoped.total_projects).toBe(2);
    expect(scoped.total).toBe(1);
    expect(scoped.days?.[0]).toMatchObject({ date: "2026-03-18", count: 2 });
    expect(scoped.newest_project_at).toBe("2026-03-18T11:00:00.000Z");

    const unknown = deriveProjectCalendar(PROJECTS, ORGANIZATIONS, NOW, {
      orgId: "00000000-0000-4000-8000-000000000000",
    });
    expect(unknown).toMatchObject({ days: [], total: 0, total_projects: 0, newest_project_at: null });
  });

  it("filters by lifecycle without disturbing the totals invariant", () => {
    const archived = deriveProjectCalendar(PROJECTS, ORGANIZATIONS, NOW, {
      lifecycle: "archived",
    });
    expect(archived.total_projects).toBe(1);
    expect(archived.by_lifecycle).toEqual([
      { lifecycle: "active", count: 0 },
      { lifecycle: "archived", count: 1 },
    ]);
    expect(archived.days).toEqual([
      {
        date: "2026-03-18",
        count: 1,
        by_lifecycle: [
          { lifecycle: "active", count: 0 },
          { lifecycle: "archived", count: 1 },
        ],
      },
    ]);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveProjectCalendar(PROJECTS, ORGANIZATIONS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-03-19"]);
    expect(limited.total).toBe(2);
    expect(limited.total_projects).toBe(4);
    expect(limited.newest_project_at).toBe("2026-03-19T15:00:00.000Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(projectCalendarQueryParams()).toEqual({ org_id: undefined, lifecycle: undefined, limit: undefined });
    expect(
      projectCalendarQueryParams({
        orgId: ORG2,
        lifecycle: "active",
        limit: 7,
      }),
    ).toEqual({ org_id: ORG2, lifecycle: "active", limit: 7 });
  });
});

describe("validateProjectCalendarArgs", () => {
  it("accepts valid scopes and bounds", () => {
    expect(() => validateProjectCalendarArgs()).not.toThrow();
    expect(() => validateProjectCalendarArgs({ orgId: ORG1 })).not.toThrow();
    expect(() =>
      validateProjectCalendarArgs({ orgId: ORG1, lifecycle: "active", limit: 365 }),
    ).not.toThrow();
  });

  it.each([
    [{ orgId: "not-a-uuid" }, "org_id"],
    [{ lifecycle: "paused" as never }, "lifecycle"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateProjectCalendarArgs(options);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
