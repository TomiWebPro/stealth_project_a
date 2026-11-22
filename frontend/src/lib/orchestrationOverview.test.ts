import { describe, expect, it } from "vitest";

import {
  DEFAULT_OVERVIEW_RECENT_LIMIT,
  deriveOrchestrationOverview,
  orchestrationOverviewQueryParams,
  validateOrchestrationOverviewArgs,
} from "./orchestrationOverview";
import { deriveOrchestrationFeed } from "./orchestrationFeed";
import { deriveOrchestrationStats } from "./orchestrationStats";
import type { OrchestrationPlan, OrchestrationRun } from "./types";
import type { Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

const PLANS: readonly OrchestrationPlan[] = [
  {
    plan_id: "0b5c1e2a-3000-4000-8000-000000000001",
    project_id: P1,
    goal: "first",
    steps: [{ step_id: "s1", operation_id: "dataset-prep" }, { step_id: "s2", operation_id: "lora-train" }],
    created_at: "2026-03-18T08:00:00.000Z",
  },
  {
    plan_id: "0b5c1e2a-3000-4000-8000-000000000002",
    project_id: P1,
    goal: "second",
    steps: [{ step_id: "s3", operation_id: "text-to-image" }],
    created_at: "2026-03-19T08:00:00.000Z",
  },
  {
    plan_id: "0b5c1e2a-3000-4000-8000-000000000003",
    project_id: P2,
    goal: "third",
    created_at: "2026-03-19T11:00:00.000Z",
  },
];

const RUNS: readonly OrchestrationRun[] = [
  {
    run_id: "0b5c1e2a-3001-4000-8000-000000000001",
    plan_id: "0b5c1e2a-3000-4000-8000-000000000001",
    stage: "done",
    job_ids: ["job-1", "job-2"],
    created_at: "2026-03-20T08:00:00.000Z",
  },
  {
    run_id: "0b5c1e2a-3001-4000-8000-000000000002",
    plan_id: "0b5c1e2a-3000-4000-8000-000000000002",
    stage: "submit",
    job_ids: ["job-3"],
    created_at: "2026-03-19T09:00:00.000Z",
  },
  {
    run_id: "0b5c1e2a-3001-4000-8000-000000000003",
    plan_id: "0b5c1e2a-3000-4000-8000-000000000003",
    stage: "collect",
    created_at: "2026-03-19T12:00:00.000Z",
  },
];

describe("deriveOrchestrationOverview", () => {
  it("returns a zero-filled snapshot when no plans/runs are in scope", () => {
    expect(deriveOrchestrationOverview([], [], PROJECTS, NOW)).toEqual({
      counts: { plans: 0, runs: 0, steps: 0, jobs_linked: 0 },
      by_stage: [
        { stage: "plan", count: 0 },
        { stage: "resolve", count: 0 },
        { stage: "submit", count: 0 },
        { stage: "await", count: 0 },
        { stage: "collect", count: 0 },
        { stage: "done", count: 0 },
      ],
      by_project: [],
      recent_items: [],
      newest_plan_at: null,
      newest_run_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW);
    const stats = deriveOrchestrationStats(PLANS, RUNS, NOW);
    const feed = deriveOrchestrationFeed(PLANS, RUNS, PROJECTS, NOW, {
      limit: DEFAULT_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      plans: stats.total_plans,
      runs: stats.total_runs,
      steps: stats.total_steps,
      jobs_linked: stats.total_jobs_linked,
    });
    expect(overview.by_stage).toEqual(stats.by_stage);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_items).toEqual(feed.items);
    expect(overview.newest_plan_at).toBe(stats.newest_plan_at);
    expect(overview.newest_run_at).toBe(stats.newest_run_at);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, kind, id) tie-break: the newest run wins.
    expect(overview.recent_items?.map((item) => item.id)).toEqual([
      RUNS[0]?.run_id,
      RUNS[2]?.run_id,
      PLANS[2]?.plan_id,
      RUNS[1]?.run_id,
      PLANS[1]?.plan_id,
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW);
    const limited = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_stage).toEqual(whole.by_stage);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_plan_at).toBe(whole.newest_plan_at);
    expect(limited.newest_run_at).toBe(whole.newest_run_at);
    expect(limited.recent_items).toEqual(whole.recent_items?.slice(0, 1));
  });

  it("narrows only recent_items by kind, leaving the stats-shared views intact", () => {
    const whole = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW);
    const plansOnly = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW, { kind: "plan" });
    const runsOnly = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW, { kind: "run" });

    for (const narrowed of [plansOnly, runsOnly]) {
      expect(narrowed.counts).toEqual(whole.counts);
      expect(narrowed.by_stage).toEqual(whole.by_stage);
      expect(narrowed.by_project).toEqual(whole.by_project);
      expect(narrowed.newest_plan_at).toBe(whole.newest_plan_at);
      expect(narrowed.newest_run_at).toBe(whole.newest_run_at);
    }
    expect(plansOnly.recent_items?.every((item) => item.kind === "plan")).toBe(true);
    expect(plansOnly.recent_items).toHaveLength(3);
    expect(runsOnly.recent_items?.every((item) => item.kind === "run")).toBe(true);
    expect(runsOnly.recent_items).toHaveLength(3);
  });

  it("scopes counts, breakdowns, recency and recent items to one project", () => {
    const overview = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW, { projectId: P1 });

    expect(overview.counts).toEqual({ plans: 2, runs: 2, steps: 3, jobs_linked: 3 });
    expect(overview.by_project).toEqual([{ project_id: P1, plans: 2, runs: 2 }]);
    expect(overview.recent_items?.every((item) => item.project_id === P1)).toBe(true);
    expect(overview.newest_plan_at).toBe("2026-03-19T08:00:00.000Z");
    expect(overview.newest_run_at).toBe("2026-03-20T08:00:00.000Z");

    // A well-formed but unseeded project is handled by the fetch layer as a 404;
    // the derivation itself yields a zero-filled snapshot.
    const empty = deriveOrchestrationOverview(PLANS, RUNS, PROJECTS, NOW, { projectId: P3 });
    expect(empty.counts).toEqual({ plans: 0, runs: 0, steps: 0, jobs_linked: 0 });
    expect(empty.recent_items).toEqual([]);
    expect(empty.newest_plan_at).toBeNull();
    expect(empty.newest_run_at).toBeNull();
  });
});

describe("validateOrchestrationOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateOrchestrationOverviewArgs()).not.toThrow();
    expect(() =>
      validateOrchestrationOverviewArgs({ projectId: P1, kind: "run", recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateOrchestrationOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it("rejects an unknown kind with the shared 422 envelope", () => {
    try {
      validateOrchestrationOverviewArgs({ kind: "bogus" as "plan" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "kind" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateOrchestrationOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("orchestrationOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(orchestrationOverviewQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope, kind and page bound", () => {
    expect(
      orchestrationOverviewQueryParams({ projectId: P1, kind: "plan", recentLimit: 2 }),
    ).toEqual({ project_id: P1, kind: "plan", recent_limit: 2 });
  });
});
