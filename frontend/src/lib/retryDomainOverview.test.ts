import { describe, expect, it } from "vitest";

import {
  DEFAULT_RETRY_OVERVIEW_RECENT_LIMIT,
  deriveRetryDomainOverview,
  retryDomainOverviewQueryParams,
  validateRetryDomainOverviewArgs,
} from "./retryDomainOverview";
import { deriveRetryFeed } from "./retryFeed";
import type { JobRetryRecord } from "./retryStats";
import { deriveRetryStats } from "./retryStats";
import type { Job, Project } from "./types";

const NOW = "2026-11-19T12:00:00Z";
const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";
const UNKNOWN = "00000000-0000-4000-8000-0000000000ff";

const projects: Project[] = [
  {
    id: P1,
    name: "Moonshot",
    org_id: "aaaaaaaa-1111-4111-8111-111111111111",
    description: null,
    archived: false,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: P2,
    name: "Brand Film",
    org_id: "aaaaaaaa-1111-4111-8111-111111111111",
    description: null,
    archived: false,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

function job(
  id: string,
  projectId: string,
  status: Job["status"],
  createdAt: string,
  finishedAt: string | null = null,
  attempt = 1,
): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "lora-train",
    schema_version: "1.0.0",
    status,
    attempt,
    created_by: "user-1",
    created_at: createdAt,
    started_at: createdAt,
    finished_at: finishedAt,
  };
}

const jobs: Job[] = [
  job("job-a", P1, "failed", "2026-01-02T00:00:00Z", "2026-01-05T00:00:00Z", 2),
  job("job-b", P1, "succeeded", "2026-01-03T00:00:00Z", "2026-01-04T00:00:00Z", 2),
  job("job-c", P2, "failed", "2026-01-06T00:00:00Z"),
];

const retries: JobRetryRecord[] = [
  { job_id: "job-a" },
  { job_id: "job-a" }, // retried twice
  { job_id: "job-b" },
  { job_id: "job-c" },
  { job_id: "job-orphan" }, // excluded
];

describe("deriveRetryDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no retries", () => {
    expect(deriveRetryDomainOverview([], jobs, projects, NOW)).toEqual({
      counts: { total_retries: 0, total_jobs: 0 },
      by_status: [
        { status: "queued", jobs: 0 },
        { status: "running", jobs: 0 },
        { status: "succeeded", jobs: 0 },
        { status: "failed", jobs: 0 },
        { status: "canceled", jobs: 0 },
      ],
      by_project: [],
      recent_retries: [],
      newest_retry_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveRetryDomainOverview(retries, jobs, projects, NOW);
    const stats = deriveRetryStats(retries, jobs, NOW);
    const feed = deriveRetryFeed(retries, jobs, projects, NOW, {
      limit: DEFAULT_RETRY_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_retries: stats.total_retries,
      total_jobs: stats.total_jobs,
    });
    expect(overview.counts).toEqual({ total_retries: 4, total_jobs: 3 });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_retries).toEqual(feed.items);
    expect(overview.newest_retry_at).toBe(stats.newest_retry_at);
    expect(overview.newest_retry_at).toBe("2026-01-06T00:00:00Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (retried_at, job_id) tie-break; duplicate ledger
    // entries collapse to one row per retried job.
    expect(overview.recent_retries?.map((item) => item.job_id)).toEqual([
      "job-c",
      "job-a",
      "job-b",
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveRetryDomainOverview(retries, jobs, projects, NOW);
    const limited = deriveRetryDomainOverview(retries, jobs, projects, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_retry_at).toBe(whole.newest_retry_at);
    expect(limited.recent_retries).toEqual(whole.recent_retries?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent retries to one project", () => {
    const overview = deriveRetryDomainOverview(retries, jobs, projects, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({ total_retries: 1, total_jobs: 1 });
    expect(overview.recent_retries?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.newest_retry_at).toBe("2026-01-06T00:00:00Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveRetryDomainOverview(retries, jobs, projects, NOW, { projectId: UNKNOWN });
    expect(empty.counts).toEqual({ total_retries: 0, total_jobs: 0 });
    expect(empty.by_project).toEqual([]);
    expect(empty.recent_retries).toEqual([]);
    expect(empty.newest_retry_at).toBeNull();
  });
});

describe("validateRetryDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateRetryDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateRetryDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateRetryDomainOverviewArgs({ projectId: "not-a-uuid" });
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
    expect(() => validateRetryDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("retryDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(retryDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(retryDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});
