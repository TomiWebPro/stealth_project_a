import { describe, expect, it } from "vitest";

import type { Job, Project } from "./types";
import { JOB_STATUSES, deriveJobStats } from "./jobStats";
import { deriveJobFeed } from "./jobFeed";
import {
  DEFAULT_JOB_OVERVIEW_RECENT_LIMIT,
  deriveJobDomainOverview,
  jobDomainOverviewQueryParams,
  validateJobDomainOverviewArgs,
} from "./jobDomainOverview";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

function job(id: string, overrides: Partial<Job> = {}): Job {
  return {
    id,
    project_id: P1,
    operation_id: "text-to-image",
    schema_version: "1.0",
    status: "succeeded",
    progress: 100,
    attempt: 1,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
    started_at: "2026-01-01T00:00:10.000Z",
    finished_at: "2026-01-01T00:00:40.000Z",
    ...overrides,
  };
}

const JOBS: readonly Job[] = [
  job("j1", {
    created_at: "2026-03-18T08:00:00.000Z",
    operation_id: "text-to-image",
    status: "succeeded",
    started_at: "2026-03-18T08:00:10.000Z",
    finished_at: "2026-03-18T08:00:50.000Z",
  }),
  job("j2", {
    created_at: "2026-03-19T08:00:00.000Z",
    operation_id: "lora-train",
    status: "running",
    started_at: "2026-03-19T08:00:10.000Z",
    finished_at: null,
  }),
  job("j3", {
    project_id: P2,
    created_at: "2026-03-20T08:00:00.000Z",
    operation_id: "lora-train",
    status: "failed",
    started_at: "2026-03-20T08:00:10.000Z",
    finished_at: "2026-03-20T08:01:10.000Z",
  }),
];

describe("deriveJobDomainOverview", () => {
  it("returns a zero-filled snapshot when no jobs are in scope", () => {
    expect(deriveJobDomainOverview([], PROJECTS, NOW)).toEqual({
      counts: {
        total: 0,
        in_flight: 0,
        completed: 0,
        success_rate: 0,
        average_duration_seconds: null,
      },
      by_status: JOB_STATUSES.map((status) => ({ status, count: 0 })),
      by_operation: [],
      recent_jobs: [],
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveJobDomainOverview(JOBS, PROJECTS, NOW);
    const stats = deriveJobStats(JOBS, NOW);
    const feed = deriveJobFeed(JOBS, PROJECTS, NOW, {
      limit: DEFAULT_JOB_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      in_flight: stats.in_flight,
      completed: stats.completed,
      success_rate: stats.success_rate,
      average_duration_seconds: stats.average_duration_seconds,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_operation).toEqual(stats.by_operation);
    expect(overview.recent_jobs).toEqual(feed.items);
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, job_id) tie-break.
    expect(overview.recent_jobs?.map((item) => item.job_id)).toEqual(["j3", "j2", "j1"]);
  });

  it("bounds only the recent page while counts, breakdowns and signals stay whole-scope", () => {
    const whole = deriveJobDomainOverview(JOBS, PROJECTS, NOW);
    const limited = deriveJobDomainOverview(JOBS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_operation).toEqual(whole.by_operation);
    expect(limited.recent_jobs).toEqual(whole.recent_jobs?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent jobs to one project", () => {
    const overview = deriveJobDomainOverview(JOBS, PROJECTS, NOW, { projectId: P2 });

    expect(overview.counts.total).toBe(1);
    expect(overview.recent_jobs?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.recent_jobs?.map((item) => item.job_id)).toEqual(["j3"]);

    // A well-formed but unseeded project is handled by the fetch layer as a 404;
    // the derivation itself yields a zero-filled snapshot.
    const empty = deriveJobDomainOverview(JOBS, PROJECTS, NOW, { projectId: P3 });
    expect(empty.counts.total).toBe(0);
    expect(empty.recent_jobs).toEqual([]);
  });
});

describe("validateJobDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateJobDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateJobDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateJobDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateJobDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("jobDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(jobDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(jobDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});
