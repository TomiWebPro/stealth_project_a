import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveJobOverview } from "./jobOverview";
import type { JobEvent } from "./types";
import type { Job, Project } from "./types";
import type { JobRetryRecord } from "./retryStats";
import {
  DEFAULT_WORKSPACE_JOB_BOARD_LIMIT,
  deriveWorkspaceJobBoard,
  validateWorkspaceJobBoardArgs,
  workspaceJobBoardQueryParams,
} from "./workspaceJobs";
import type { WorkspaceJobBoardSeeds } from "./workspaceJobs";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const J1 = "2b5c1e2a-3000-4000-8000-000000000001";
const J2 = "2b5c1e2a-3000-4000-8000-000000000002";
const J3 = "2b5c1e2a-3000-4000-8000-000000000003";
const J4 = "2b5c1e2a-3000-4000-8000-000000000004";
const J5 = "2b5c1e2a-3000-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(60),
    updated_at: at(60),
  };
}

function job(
  id: string,
  projectId: string,
  status: Job["status"],
  minutesAgo: number,
  overrides: Partial<Job> = {},
): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "image-to-video",
    schema_version: "1",
    status,
    progress: 0.5,
    attempt: 1,
    created_by: "creator",
    created_at: at(minutesAgo),
    ...overrides,
  };
}

function event(id: string, type: JobEvent["type"], minutesAgo: number): JobEvent {
  return {
    type,
    job_id: id,
    seq: 1,
    timestamp: at(minutesAgo),
  };
}

function retry(id: string): JobRetryRecord {
  return { job_id: id };
}

function seeds(overrides: Partial<WorkspaceJobBoardSeeds> = {}): WorkspaceJobBoardSeeds {
  return {
    projects: [project(P1, "Film"), project(P2, "Archive")],
    jobs: [
      // Two events + one retry: exercises the canonical overview counts reused
      // per board row.
      job(J1, P1, "running", 30),
      job(J2, P1, "succeeded", 20),
      job(J3, P2, "failed", 10),
      job(J4, P1, "queued", 5),
      // project not in the store -> joined "Unknown project" fallback.
      job(J5, UNKNOWN_PROJECT, "canceled", 1),
    ],
    events: [event(J1, "status", 4), event(J1, "progress", 3), event(J3, "error", 2)],
    retries: [retry(J1)],
    now: NOW,
    ...overrides,
  };
}

const boardSeeds = seeds();
const j1Overview = deriveJobOverview(J1, boardSeeds, { recentLimit: 0 });

describe("deriveWorkspaceJobBoard", () => {
  it("pages jobs newest-first with whole-scope totals and zero-filled status buckets", () => {
    const result = deriveWorkspaceJobBoard(seeds());
    expect(result.total).toBe(5);
    expect(result.jobs?.map((row) => row.job_id)).toEqual([J5, J4, J3, J2, J1]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_status).toEqual([
      { status: "queued", count: 1 },
      { status: "running", count: 1 },
      { status: "succeeded", count: 1 },
      { status: "failed", count: 1 },
      { status: "canceled", count: 1 },
    ]);
  });

  it("composes each row from the canonical single-job overview derivation", () => {
    const row = deriveWorkspaceJobBoard(seeds()).jobs?.find((item) => item.job_id === J1);
    expect(row).toEqual({
      job_id: j1Overview.job_id,
      project_id: j1Overview.project_id,
      project_name: j1Overview.project_name,
      operation_id: j1Overview.operation_id,
      status: j1Overview.status,
      progress: j1Overview.progress,
      attempt: j1Overview.attempt,
      created_by: j1Overview.created_by,
      created_at: j1Overview.created_at,
      started_at: j1Overview.started_at,
      finished_at: j1Overview.finished_at,
      result: j1Overview.result,
      error: j1Overview.error,
      counts: j1Overview.counts,
    });
    expect(row?.counts.events).toBe(2);
    expect(row?.counts.retries).toBe(1);
  });

  it("uses an Unknown project fallback for a job whose project is missing", () => {
    const row = deriveWorkspaceJobBoard(seeds()).jobs?.find((item) => item.job_id === J5);
    expect(row?.project_name).toBe("Unknown project");
  });

  it("filters by status with whole-scope counters before the page", () => {
    const result = deriveWorkspaceJobBoard(seeds(), { status: "running" });
    expect(result.total).toBe(1);
    expect(result.jobs?.map((row) => row.job_id)).toEqual([J1]);
    expect(result.by_status?.find((bucket) => bucket.status === "running")?.count).toBe(1);
    expect(result.by_status?.find((bucket) => bucket.status === "failed")?.count).toBe(0);
  });

  it("filters by project id and joins the project display name", () => {
    const result = deriveWorkspaceJobBoard(seeds(), { projectId: P1 });
    expect(result.total).toBe(3);
    expect(result.jobs?.map((row) => row.job_id)).toEqual([J4, J2, J1]);
    expect(result.jobs?.every((row) => row.project_name === "Film")).toBe(true);
  });

  it("bounds only the page, leaving the total and breakdowns unchanged", () => {
    const result = deriveWorkspaceJobBoard(seeds(), { limit: 2 });
    expect(result.jobs?.map((row) => row.job_id)).toEqual([J5, J4]);
    expect(result.total).toBe(5);
    expect(result.by_status?.find((bucket) => bucket.status === "canceled")?.count).toBe(1);
  });

  it("breaks equal created_at ties by descending job id", () => {
    const tied = seeds({
      jobs: [job(J1, P1, "queued", 30), job(J2, P1, "queued", 30)],
    });
    expect(deriveWorkspaceJobBoard(tied).jobs?.map((row) => row.job_id)).toEqual([J2, J1]);
  });

  it("returns a zero-filled empty board for empty stores", () => {
    const result = deriveWorkspaceJobBoard(seeds({ jobs: [], events: [], retries: [] }));
    expect(result.total).toBe(0);
    expect(result.jobs).toEqual([]);
    expect(result.by_status?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.generated_at).toBe(NOW);
  });
});

describe("validateWorkspaceJobBoardArgs", () => {
  it("accepts omitted, valid and boundary options", () => {
    expect(() => validateWorkspaceJobBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceJobBoardArgs({ status: "running", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ status: "unknown" as "running" }, "status"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid option %o with a 422 naming %s", (options, field) => {
    try {
      validateWorkspaceJobBoardArgs(options);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as ApiError).details).toEqual([expect.objectContaining({ field })]);
    }
  });
});

describe("workspaceJobBoardQueryParams", () => {
  it("omits unset filters and maps option names to router query names", () => {
    expect(workspaceJobBoardQueryParams()).toEqual({
      status: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceJobBoardQueryParams({ status: "running", projectId: P1, limit: 3 }),
    ).toEqual({ status: "running", project_id: P1, limit: 3 });
  });

  it("uses a 20-item default page bound", () => {
    expect(DEFAULT_WORKSPACE_JOB_BOARD_LIMIT).toBe(20);
  });
});
