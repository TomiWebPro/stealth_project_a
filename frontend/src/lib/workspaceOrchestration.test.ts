import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { REFERENCE_NOW } from "./mock/data";
import { deriveOrchestrationFeed } from "./orchestrationFeed";
import { deriveOrchestrationStats } from "./orchestrationStats";
import { derivePlanOverview } from "./planOverview";
import { deriveRunOverview } from "./runOverview";
import type { Job, OrchestrationFeedKind, OrchestrationPlan, OrchestrationRun, Project } from "./types";
import {
  DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT,
  deriveWorkspaceOrchestration,
  validateWorkspaceOrchestrationBoardArgs,
  workspaceOrchestrationBoardQueryParams,
} from "./workspaceOrchestration";
import type {
  WorkspaceOrchestrationBoardOptions,
  WorkspaceOrchestrationBoardSeeds,
} from "./workspaceOrchestration";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "0b5c1e2a-1000-4000-8000-000000000099";
const PLAN1 = "0b5c1e2a-3000-4000-8000-000000000001";
const PLAN2 = "0b5c1e2a-3000-4000-8000-000000000002";
const RUN1 = "0b5c1e2a-3100-4000-8000-000000000001";
const RUN2 = "0b5c1e2a-3100-4000-8000-000000000002";
const JOB1 = "0b5c1e2a-4000-4000-8000-000000000001";
const JOB2 = "0b5c1e2a-4000-4000-8000-000000000002";

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    name,
    description: `About ${name}`,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function plan(id: string, projectId: string, createdAt: string): OrchestrationPlan {
  return {
    plan_id: id,
    project_id: projectId,
    goal: `Goal ${id}`,
    steps: [{ step_id: `${id}-s1`, operation_id: "text-to-image" }],
    created_at: createdAt,
  };
}

function run(id: string, planId: string, createdAt: string): OrchestrationRun {
  return {
    run_id: id,
    plan_id: planId,
    stage: "await",
    job_ids: [JOB1, JOB2],
    created_at: createdAt,
  };
}

function job(id: string): Job {
  return {
    id,
    project_id: P1,
    operation_id: "dataset-prep",
    schema_version: "v1",
    status: "running",
    attempt: 1,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-03T00:00:00.000Z",
  };
}

function seeds(overrides: Partial<WorkspaceOrchestrationBoardSeeds> = {}): WorkspaceOrchestrationBoardSeeds {
  return {
    plans: [
      plan(PLAN1, P1, "2026-01-05T00:00:00.000Z"),
      plan(PLAN2, P2, "2026-01-01T00:00:00.000Z"),
    ],
    runs: [
      run(RUN1, PLAN1, "2026-01-04T00:00:00.000Z"),
      run(RUN2, PLAN2, "2026-01-02T00:00:00.000Z"),
    ],
    projects: [project(P1, "Moonshot"), project(P2, "Quiet")],
    jobs: [job(JOB1), job(JOB2)],
    now: REFERENCE_NOW,
    ...overrides,
  };
}

const ALL = Number.MAX_SAFE_INTEGER;

describe("deriveWorkspaceOrchestration", () => {
  it("pages entries newest-first with a whole-scope total matching the canonical feed", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source, { limit: ALL });
    const feed = deriveOrchestrationFeed(source.plans, source.runs, source.projects, source.now, {
      limit: ALL,
    });
    expect(board.total).toBe(feed.total);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.entries ?? []).map((row) => [row.kind, row.id])).toEqual(
      (feed.items ?? []).map((row) => [row.kind, row.id]),
    );
  });

  it("reuses the canonical plan-overview counts so a plan row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source);
    const row = (board.entries ?? []).find((candidate) => candidate.kind === "plan");
    expect(row).toBeDefined();
    const overview = derivePlanOverview(PLAN1, source.plans, source.runs, source.projects, source.now, {
      recentLimit: 0,
    });
    expect(row?.plan_counts).toEqual(overview.counts);
    expect(row?.run_counts).toBeNull();
    expect(row).not.toHaveProperty("recent_runs");
    expect(row).not.toHaveProperty("generated_at");
  });

  it("reuses the canonical run-overview counts so a run row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source);
    const row = (board.entries ?? []).find((candidate) => candidate.kind === "run");
    expect(row).toBeDefined();
    const overview = deriveRunOverview(
      row?.run_id ?? "",
      source.runs,
      source.plans,
      source.jobs,
      source.projects,
      source.now,
      { recentLimit: 0 },
    );
    expect(row?.run_counts).toEqual(overview.counts);
    expect(row?.plan_counts).toBeNull();
    expect(row).not.toHaveProperty("recent_jobs");
    expect(row).not.toHaveProperty("generated_at");
  });

  it("reuses the canonical orchestration-stats breakdown unmodified", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source);
    expect(board.by_stage).toEqual(
      deriveOrchestrationStats(source.plans, source.runs, source.now).by_stage,
    );
  });

  it("bounds only the page: total and breakdown describe the whole scope", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source, { limit: 1 });
    expect(board.entries).toHaveLength(1);
    expect(board.total).toBe(
      deriveOrchestrationFeed(source.plans, source.runs, source.projects, source.now, { limit: ALL })
        .total,
    );
    expect(board.by_stage).toEqual(
      deriveOrchestrationStats(source.plans, source.runs, source.now).by_stage,
    );
  });

  it("narrows rows and total for a kind scope while by_stage stays whole-scope", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source, { kind: "run" });
    expect((board.entries ?? []).every((row) => row.kind === "run")).toBe(true);
    expect(board.total).toBe(
      deriveOrchestrationFeed(source.plans, source.runs, source.projects, source.now, {
        kind: "run",
        limit: ALL,
      }).total,
    );
    expect(board.by_stage).toEqual(
      deriveOrchestrationStats(source.plans, source.runs, source.now).by_stage,
    );
  });

  it("narrows rows, total and breakdown together for a project scope", () => {
    const source = seeds();
    const board = deriveWorkspaceOrchestration(source, { projectId: P1 });
    expect((board.entries ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(board.total).toBe(
      deriveOrchestrationFeed(source.plans, source.runs, source.projects, source.now, {
        projectId: P1,
        limit: ALL,
      }).total,
    );
    expect(board.by_stage).toEqual(
      deriveOrchestrationStats(source.plans, source.runs, source.now, { projectId: P1 }).by_stage,
    );
  });

  it("returns a zero-filled board for an unknown-but-valid project (never a 404 here)", () => {
    const board = deriveWorkspaceOrchestration(seeds(), { projectId: UNKNOWN_PROJECT });
    expect(board.entries).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_stage?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspaceOrchestration(
      seeds({ plans: [], runs: [], projects: [], jobs: [] }),
    );
    expect(board.entries).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_stage?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("uses a default page limit of 50", () => {
    expect(DEFAULT_WORKSPACE_ORCHESTRATION_BOARD_LIMIT).toBe(50);
  });
});

describe("validateWorkspaceOrchestrationBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceOrchestrationBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceOrchestrationBoardArgs({ projectId: P1, kind: "plan", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { kind: "bogus" as OrchestrationFeedKind },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceOrchestrationBoardArgs(bad as WorkspaceOrchestrationBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceOrchestrationBoardArgs(bad as WorkspaceOrchestrationBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceOrchestrationBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceOrchestrationBoardQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(
      workspaceOrchestrationBoardQueryParams({ projectId: P1, kind: "run", limit: 5 }),
    ).toEqual({ project_id: P1, kind: "run", limit: 5 });
  });
});
