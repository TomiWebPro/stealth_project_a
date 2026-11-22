import { describe, expect, it } from "vitest";

import {
  DEFAULT_CALENDAR_LIMIT,
  deriveOrchestrationCalendar,
  orchestrationCalendarQueryParams,
  validateOrchestrationCalendarArgs,
} from "./orchestrationCalendar";
import type { OrchestrationPlan, OrchestrationRun, Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

const PLANS: readonly OrchestrationPlan[] = [
  { plan_id: "plan-a1", project_id: P1, goal: "Plan A1", created_at: "2026-03-18T08:00:00.000Z" },
  { plan_id: "plan-a2", project_id: P1, goal: "Plan A2", created_at: "2026-03-19T08:00:00.000Z" },
  { plan_id: "plan-b1", project_id: P2, goal: "Plan B1", created_at: "2026-03-19T10:00:00.000Z" },
];

const RUNS: readonly OrchestrationRun[] = [
  {
    run_id: "run-a1",
    plan_id: "plan-a1",
    stage: "done",
    job_ids: ["job-1"],
    created_at: "2026-03-18T09:00:00.000Z",
  },
  {
    run_id: "run-b1",
    plan_id: "plan-b1",
    stage: "plan",
    job_ids: ["job-2", "job-3"],
    created_at: "2026-03-19T11:00:00.000Z",
  },
  // Orphan run (missing plan) is excluded, matching the orchestration feed.
  {
    run_id: "run-orphan",
    plan_id: "plan-missing",
    stage: "plan",
    job_ids: ["job-x"],
    created_at: "2026-03-20T09:00:00.000Z",
  },
];

describe("deriveOrchestrationCalendar", () => {
  it("returns a zero-filled calendar when no plans/runs are in scope", () => {
    expect(deriveOrchestrationCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_items: 0,
      by_kind: [
        { kind: "plan", count: 0 },
        { kind: "run", count: 0 },
      ],
      newest_item_at: null,
      generated_at: NOW,
    });
  });

  it("buckets plans/runs into newest-first UTC days with zero-filled per-day kinds", () => {
    const calendar = deriveOrchestrationCalendar(PLANS, RUNS, PROJECTS, NOW);

    expect(calendar.total).toBe(2);
    expect(calendar.total_items).toBe(5);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_item_at).toBe("2026-03-19T11:00:00.000Z");
    expect(calendar.by_kind).toEqual([
      { kind: "plan", count: 3 },
      { kind: "run", count: 2 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-03-19",
        count: 3,
        by_kind: [
          { kind: "plan", count: 2 },
          { kind: "run", count: 1 },
        ],
      },
      {
        date: "2026-03-18",
        count: 2,
        by_kind: [
          { kind: "plan", count: 1 },
          { kind: "run", count: 1 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(
      deriveOrchestrationCalendar(
        [...PLANS].reverse(),
        [...RUNS].reverse(),
        PROJECTS,
        NOW,
      ),
    ).toEqual(calendar);
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = deriveOrchestrationCalendar(PLANS, RUNS, PROJECTS, NOW, { projectId: P1 });
    expect(scoped.total_items).toBe(3);
    expect(scoped.total).toBe(2);
    expect(scoped.newest_item_at).toBe("2026-03-19T08:00:00.000Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);

    const empty = deriveOrchestrationCalendar(PLANS, RUNS, PROJECTS, NOW, { projectId: P3 });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_items: 0,
      newest_item_at: null,
    });
    expect(empty.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("filters to one orchestration kind with a zero-filled complementary bucket", () => {
    const runs = deriveOrchestrationCalendar(PLANS, RUNS, PROJECTS, NOW, { kind: "run" });
    expect(runs.total_items).toBe(2);
    expect(runs.by_kind).toEqual([
      { kind: "plan", count: 0 },
      { kind: "run", count: 2 },
    ]);
    expect(runs.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);
    for (const day of runs.days ?? []) {
      expect(day.by_kind?.[0]?.count).toBe(0);
      expect(day.by_kind?.[1]?.count).toBe(day.count);
    }
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveOrchestrationCalendar(PLANS, RUNS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-03-19"]);
    expect(limited.total).toBe(2);
    expect(limited.total_items).toBe(5);
    expect(limited.newest_item_at).toBe("2026-03-19T11:00:00.000Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(orchestrationCalendarQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(orchestrationCalendarQueryParams({ projectId: P2, kind: "run", limit: 7 })).toEqual({
      project_id: P2,
      kind: "run",
      limit: 7,
    });
  });
});

describe("validateOrchestrationCalendarArgs", () => {
  it("accepts valid scopes, filters and bounds", () => {
    expect(() => validateOrchestrationCalendarArgs()).not.toThrow();
    expect(() => validateOrchestrationCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateOrchestrationCalendarArgs({ kind: "plan" })).not.toThrow();
    expect(() =>
      validateOrchestrationCalendarArgs({ projectId: P1, kind: "run", limit: 365 }),
    ).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ kind: "mystery" }, "kind"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateOrchestrationCalendarArgs(options as never);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
