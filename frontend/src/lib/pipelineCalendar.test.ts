import { describe, expect, it } from "vitest";

import {
  DEFAULT_CALENDAR_LIMIT,
  derivePipelineCalendar,
  pipelineCalendarQueryParams,
  validatePipelineCalendarArgs,
} from "./pipelineCalendar";
import type { PipelineChainRecord } from "./pipelineStats";
import type { Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

const CHAINS: readonly PipelineChainRecord[] = [
  {
    id: "0b5c1e2a-4000-4000-8000-000000000001",
    kind: "training",
    project_id: P1,
    created_at: "2026-03-18T08:00:00.000Z",
    job_ids: ["job-1"],
  },
  {
    id: "0b5c1e2a-4000-4000-8000-000000000002",
    kind: "shot",
    project_id: P1,
    created_at: "2026-03-19T08:00:00.000Z",
    job_id: "job-2",
  },
  {
    id: "0b5c1e2a-4000-4000-8000-000000000003",
    kind: "splat",
    project_id: P2,
    created_at: "2026-03-19T11:00:00.000Z",
    job_ids: ["job-3", "job-4"],
  },
  {
    id: "0b5c1e2a-4000-4000-8000-000000000004",
    kind: "training",
    project_id: P2,
    created_at: "2026-03-19T15:00:00.000Z",
    job_id: "job-5",
  },
];

describe("derivePipelineCalendar", () => {
  it("returns a zero-filled calendar when no chains are in scope", () => {
    expect(derivePipelineCalendar([], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_chains: 0,
      by_kind: [
        { kind: "training", count: 0 },
        { kind: "shot", count: 0 },
        { kind: "splat", count: 0 },
      ],
      newest_chain_at: null,
      generated_at: NOW,
    });
  });

  it("buckets chains into newest-first UTC days with zero-filled per-day kinds", () => {
    const calendar = derivePipelineCalendar(CHAINS, PROJECTS, NOW);

    expect(calendar.total).toBe(2);
    expect(calendar.total_chains).toBe(4);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_chain_at).toBe("2026-03-19T15:00:00.000Z");
    expect(calendar.by_kind).toEqual([
      { kind: "training", count: 2 },
      { kind: "shot", count: 1 },
      { kind: "splat", count: 1 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-03-19",
        count: 3,
        by_kind: [
          { kind: "training", count: 1 },
          { kind: "shot", count: 1 },
          { kind: "splat", count: 1 },
        ],
      },
      {
        date: "2026-03-18",
        count: 1,
        by_kind: [
          { kind: "training", count: 1 },
          { kind: "shot", count: 0 },
          { kind: "splat", count: 0 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(derivePipelineCalendar([...CHAINS].reverse(), PROJECTS, NOW)).toEqual(calendar);
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = derivePipelineCalendar(CHAINS, PROJECTS, NOW, { projectId: P1 });
    expect(scoped.total_chains).toBe(2);
    expect(scoped.total).toBe(2);
    expect(scoped.newest_chain_at).toBe("2026-03-19T08:00:00.000Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);

    const empty = derivePipelineCalendar(CHAINS, PROJECTS, NOW, { projectId: P3 });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_chains: 0,
      newest_chain_at: null,
    });
    expect(empty.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("filters to one pipeline kind with a zero-filled complementary bucket", () => {
    const trainings = derivePipelineCalendar(CHAINS, PROJECTS, NOW, { kind: "training" });
    expect(trainings.total_chains).toBe(2);
    expect(trainings.by_kind).toEqual([
      { kind: "training", count: 2 },
      { kind: "shot", count: 0 },
      { kind: "splat", count: 0 },
    ]);
    expect(trainings.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);
    for (const day of trainings.days ?? []) {
      expect(day.by_kind?.[0]?.count).toBe(day.count);
      expect(day.by_kind?.[1]?.count).toBe(0);
      expect(day.by_kind?.[2]?.count).toBe(0);
    }
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = derivePipelineCalendar(CHAINS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-03-19"]);
    expect(limited.total).toBe(2);
    expect(limited.total_chains).toBe(4);
    expect(limited.newest_chain_at).toBe("2026-03-19T15:00:00.000Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(pipelineCalendarQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(pipelineCalendarQueryParams({ projectId: P2, kind: "splat", limit: 7 })).toEqual({
      project_id: P2,
      kind: "splat",
      limit: 7,
    });
  });
});

describe("validatePipelineCalendarArgs", () => {
  it("accepts valid scopes, filters and bounds", () => {
    expect(() => validatePipelineCalendarArgs()).not.toThrow();
    expect(() => validatePipelineCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validatePipelineCalendarArgs({ kind: "shot" })).not.toThrow();
    expect(() =>
      validatePipelineCalendarArgs({ projectId: P1, kind: "training", limit: 365 }),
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
      validatePipelineCalendarArgs(options as never);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
