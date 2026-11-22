import { describe, expect, it } from "vitest";
import type { JobDomainOverview, JobFeedItem } from "../../lib/types";
import {
  buildJobDomainOverviewOptions,
  DEFAULT_JOB_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasJobDomainOverviewData,
  JOB_DOMAIN_OVERVIEW_RECENT_LIMITS,
  jobDomainOverviewAsFeed,
  jobDomainOverviewAsStats,
  jobDomainOverviewEmptyDescription,
  jobDomainOverviewGeneratedAtLabel,
  jobDomainOverviewLimitChipLabel,
  jobDomainOverviewOperationRows,
  jobDomainOverviewRecentRows,
  jobDomainOverviewStatRows,
  jobDomainOverviewStatusRows,
  jobDomainOverviewSummary,
} from "./jobDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function job(id: string, overrides: Partial<JobFeedItem> = {}): JobFeedItem {
  return {
    job_id: id,
    project_id: P1,
    project_name: "A Short Film",
    operation_id: "dataset-prep",
    status: "running",
    progress: 0.4,
    attempt: 1,
    created_by: "11111111-1111-4111-8111-111111111111",
    created_at: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<JobDomainOverview> = {}): JobDomainOverview {
  return {
    counts: {
      total: 8,
      in_flight: 2,
      completed: 6,
      success_rate: 0.75,
      average_duration_seconds: 125,
    },
    by_status: [
      { status: "queued", count: 1 },
      { status: "running", count: 1 },
      { status: "succeeded", count: 5 },
      { status: "failed", count: 1 },
    ],
    by_operation: [
      { operation_id: "dataset-prep", total: 3, succeeded: 2, failed: 1 },
      { operation_id: "lora-train", total: 2, succeeded: 2, failed: 0 },
    ],
    recent_jobs: [
      job("11111111-1111-4111-8111-111111111111"),
      job("22222222-2222-4222-8222-222222222222", {
        project_id: P2,
        project_name: "Splat Scene",
        operation_id: "image-to-video",
        status: "succeeded",
        progress: 1,
        attempt: 2,
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: JobDomainOverview = {
  counts: { total: 0, in_flight: 0, completed: 0 },
  by_status: [],
  by_operation: [],
  recent_jobs: [],
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildJobDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildJobDomainOverviewOptions(P1, 25)).toEqual({ projectId: P1, recentLimit: 25 });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_JOB_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(JOB_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(JOB_DOMAIN_OVERVIEW_RECENT_LIMITS.map(jobDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the JobStats view model", () => {
    const stats = jobDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total: 8,
      in_flight: 2,
      completed: 6,
      success_rate: 0.75,
      average_duration_seconds: 125,
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_status).toHaveLength(4);
    expect(stats.by_operation).toHaveLength(2);
  });

  it("zero-fills every JobStats field for a missing snapshot", () => {
    const stats = jobDomainOverviewAsStats(undefined);
    expect(stats).toMatchObject({
      total: 0,
      in_flight: 0,
      completed: 0,
      average_duration_seconds: null,
      by_status: [],
      by_operation: [],
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total: -4, in_flight: Number.NaN, completed: Number.POSITIVE_INFINITY },
    });
    const stats = jobDomainOverviewAsStats(bad);
    expect(stats.total).toBe(0);
    expect(stats.in_flight).toBe(0);
    expect(stats.completed).toBe(0);
  });

  it("maps the bounded recent page onto the JobFeed view model with a whole-scope total", () => {
    const feed = jobDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(8);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.job_id).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(jobDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the five canonical execution cards plus the bounded recent count", () => {
    const rows = jobDomainOverviewStatRows(overview());
    expect(rows.map((row) => row.key)).toEqual([
      "total",
      "in_flight",
      "completed",
      "success_rate",
      "avg_duration",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Total jobs", value: "8" });
    expect(rows[1]).toMatchObject({ label: "In flight", value: "2" });
    expect(rows[2]).toMatchObject({ label: "Completed", value: "6" });
    expect(rows[3]).toMatchObject({ label: "Success rate", value: "75%" });
    expect(rows[4]).toMatchObject({ label: "Avg duration", value: "2m 5s" });
    expect(rows[5]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = jobDomainOverviewStatRows(undefined);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "—", "—", "0"]);
  });

  it("reuses the canonical zero-filled status distribution with correct shares", () => {
    const rows = jobDomainOverviewStatusRows(overview());
    expect(rows).toHaveLength(5);
    expect(rows.find((row) => row.status === "queued")).toMatchObject({ label: "Queued", count: 1 });
    expect(rows.find((row) => row.status === "running")).toMatchObject({ label: "Running", count: 1 });
    expect(rows.find((row) => row.status === "succeeded")).toMatchObject({
      label: "Succeeded",
      count: 5,
    });
    expect(rows.find((row) => row.status === "failed")).toMatchObject({
      label: "Failed",
      count: 1,
      tone: "danger",
    });
    expect(rows.find((row) => row.status === "canceled")).toMatchObject({ count: 0 });
  });

  it("reuses the canonical busiest-first per-operation breakdown", () => {
    const rows = jobDomainOverviewOperationRows(overview());
    expect(rows.map((row) => row.operationId)).toEqual(["dataset-prep", "lora-train"]);
    expect(rows[0]).toMatchObject({
      label: "Dataset Prep",
      total: 3,
      succeeded: 2,
      failed: 1,
      successPercent: 67,
    });
    expect(rows[1]).toMatchObject({
      label: "Lora Train",
      total: 2,
      succeeded: 2,
      failed: 0,
      successPercent: 100,
      tone: "success",
    });
  });

  it("zero-fills status and operation breakdowns for a missing snapshot", () => {
    expect(jobDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(jobDomainOverviewOperationRows(undefined)).toEqual([]);
  });
});

describe("recent job rows", () => {
  it("maps recent jobs to render-ready rows in wire order", () => {
    const rows = jobDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      jobId: "11111111-1111-4111-8111-111111111111",
      projectId: P1,
      projectName: "A Short Film",
      operationLabel: "Dataset Prep",
      statusLabel: "Running",
      progressPercent: 40,
      attemptLabel: "attempt 1",
    });
    expect(rows[0]?.relativeTime).toBe("1 minute ago");
    expect(rows[1]).toMatchObject({
      projectId: P2,
      projectName: "Splat Scene",
      operationLabel: "Image To Video",
      statusLabel: "Succeeded",
      progressPercent: 100,
      attemptLabel: "attempt 2",
    });
    expect(rows[1]?.relativeTime).toBe("30 minutes ago");
  });

  it("returns no rows for a missing snapshot", () => {
    expect(jobDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasJobDomainOverviewData(overview())).toBe(true);
    expect(hasJobDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasJobDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(jobDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("0s ago");
    expect(jobDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(jobDomainOverviewSummary(overview())).toBe("8 jobs · 2 in flight · 75% success");
    expect(jobDomainOverviewSummary(emptyOverview)).toBe("0 jobs · 0 in flight · — success");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(jobDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(jobDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});
