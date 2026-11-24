import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { JOB_STATUSES } from "./retryStats";
import type { JobRetryRecord } from "./retryStats";
import type { Job, JobStatus, Project } from "./types";
import {
  DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT,
  deriveWorkspaceRetries,
  validateWorkspaceRetriesBoardArgs,
  workspaceRetriesBoardQueryParams,
} from "./workspaceRetries";
import type { WorkspaceRetriesBoardOptions } from "./workspaceRetries";

const NOW = "2026-11-19T12:00:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const J1 = "0b5c1e2a-3000-4000-8000-000000000001";
const J2 = "0b5c1e2a-3000-4000-8000-000000000014";
const J3 = "0b5c1e2a-3000-4000-8000-000000000016";

function project(id: string, name: string): Project {
  return {
    id,
    name,
    org_id: "org-1",
    description: null,
    archived: false,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: NOW,
  };
}

function job(
  id: string,
  projectId: string,
  operationId: string,
  status: JobStatus,
  createdAt: string,
  finishedAt: string | null,
  attempt = 1,
): Job {
  return {
    id,
    project_id: projectId,
    operation_id: operationId,
    schema_version: "1.0.0",
    status,
    attempt,
    created_by: "user-1",
    created_at: createdAt,
    started_at: createdAt,
    finished_at: finishedAt,
  };
}

const projects = [project(P1, "Film"), project(P2, "Archive")];
const jobs = [
  job(J1, P1, "dataset-prep", "running", "2026-01-02T00:00:00Z", null, 2),
  job(J2, P2, "lora-train", "failed", "2026-01-03T00:00:00Z", "2026-01-05T00:00:00Z", 2),
  job(J3, P2, "image-to-video", "succeeded", "2026-01-04T00:00:00Z", "2026-01-06T00:00:00Z", 3),
];
const retries: JobRetryRecord[] = [
  { job_id: J1 },
  { job_id: J2 },
  { job_id: J2 }, // retried twice
  { job_id: J3 },
  { job_id: "0b5c1e2a-3000-4000-8000-0000000000ff" }, // orphan, excluded everywhere
];
const seeds = { retries, jobs, projects, now: NOW };

const zeroStatuses = JOB_STATUSES.map((status) => ({ status, jobs: 0 }));

describe("deriveWorkspaceRetries", () => {
  it("pages retried jobs newest-first with a whole-scope total and zero-filled by_status buckets", () => {
    const board = deriveWorkspaceRetries(seeds);
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(NOW);
    expect((board.retries ?? []).map((row) => row.job_id)).toEqual([J3, J2, J1]);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) =>
        bucket.status === "failed"
          ? { status: "failed", jobs: 1 }
          : bucket.status === "running"
            ? { status: "running", jobs: 1 }
            : bucket.status === "succeeded"
              ? { status: "succeeded", jobs: 1 }
              : bucket,
      ),
    );
  });

  it("reuses the canonical single-retry overview for every row (counts and recency cannot drift)", () => {
    const board = deriveWorkspaceRetries(seeds);
    expect(board.retries?.[0]).toMatchObject({
      job_id: J3,
      project_id: P2,
      project_name: "Archive",
      operation_id: "image-to-video",
      status: "succeeded",
      attempt: 3,
      retries: 1,
      retried_at: "2026-01-06T00:00:00Z", // latest of created/started/finished
      counts: { project_retries: 3, project_jobs: 2, total_retries: 4 },
    });
    expect(board.retries?.[1]).toMatchObject({
      job_id: J2,
      retries: 2,
      counts: { project_retries: 3, project_jobs: 2, total_retries: 4 },
    });
  });

  it("excludes orphan ledger entries whose job is missing", () => {
    const board = deriveWorkspaceRetries(seeds);
    expect((board.retries ?? []).some((row) => row.job_id.endsWith("00ff"))).toBe(false);
    expect(board.total).toBe(3);
  });

  it("falls back to a stable project name when the joined project is missing", () => {
    const board = deriveWorkspaceRetries({ ...seeds, projects: [] });
    expect(board.retries?.[0]?.project_name).toBe("Unknown project");
  });

  it("bounds only the page: total and by_status describe the whole scope", () => {
    const board = deriveWorkspaceRetries(seeds, { limit: 1 });
    expect((board.retries ?? []).map((row) => row.job_id)).toEqual([J3]);
    expect(board.total).toBe(3);
    expect(board.by_status?.reduce((sum, bucket) => sum + bucket.jobs, 0)).toBe(3);
  });

  it("filters by canonical lifecycle status with zero-filled buckets for the others", () => {
    const board = deriveWorkspaceRetries(seeds, { status: "failed" });
    expect((board.retries ?? []).map((row) => row.job_id)).toEqual([J2]);
    expect(board.total).toBe(1);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) =>
        bucket.status === "failed" ? { status: "failed", jobs: 1 } : bucket,
      ),
    );
  });

  it("scopes the board to one project", () => {
    const board = deriveWorkspaceRetries(seeds, { projectId: P2 });
    expect((board.retries ?? []).map((row) => row.job_id)).toEqual([J3, J2]);
    expect(board.total).toBe(2);
  });

  it("combines project, status and limit filters", () => {
    const board = deriveWorkspaceRetries(seeds, {
      projectId: P2,
      status: "failed",
      limit: 1,
    });
    expect((board.retries ?? []).map((row) => row.job_id)).toEqual([J2]);
    expect(board.total).toBe(1);
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceRetries({ retries: [], jobs: [], projects: [], now: NOW });
    expect(board.retries).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_status).toEqual(zeroStatuses);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceRetriesBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceRetriesBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceRetriesBoardArgs({ status: "failed", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { status: "not-a-status" as "failed" },
    { projectId: "not-a-uuid" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceRetriesBoardArgs(bad)).toThrowError(ApiError);
    try {
      validateWorkspaceRetriesBoardArgs(bad);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceRetriesBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceRetriesBoardQueryParams()).toEqual({
      status: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceRetriesBoardQueryParams({ status: "running", projectId: P1, limit: 5 }),
    ).toEqual({ status: "running", project_id: P1, limit: 5 });
  });

  it("keeps the option type restricted to canonical statuses", () => {
    const options: WorkspaceRetriesBoardOptions = { status: "queued" };
    expect(options.status).toBe("queued");
  });
});
