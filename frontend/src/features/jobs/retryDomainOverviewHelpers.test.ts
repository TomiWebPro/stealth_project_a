import { describe, expect, it } from "vitest";
import type { RetryDomainOverview, RetryFeedItem } from "../../lib/types";
import {
  buildRetryDomainOverviewOptions,
  DEFAULT_RETRY_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasRetryDomainOverviewData,
  RETRY_DOMAIN_OVERVIEW_RECENT_LIMITS,
  retryDomainOverviewAsFeed,
  retryDomainOverviewAsStats,
  retryDomainOverviewEmptyDescription,
  retryDomainOverviewGeneratedAtLabel,
  retryDomainOverviewLimitChipLabel,
  retryDomainOverviewNewestLabel,
  retryDomainOverviewProjectRows,
  retryDomainOverviewRecentRows,
  retryDomainOverviewStatRows,
  retryDomainOverviewStatusRows,
  retryDomainOverviewSummary,
} from "./retryDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const PROJECT_A = "proj-aaaa-2222";
const PROJECT_B = "proj-bbbb-3333";

function recent(overrides: Partial<RetryFeedItem> = {}): RetryFeedItem {
  return {
    job_id: "job-aaaa-1111",
    project_id: PROJECT_A,
    project_name: "A Short Film",
    operation_id: "dataset-prep",
    status: "running",
    attempt: 2,
    retries: 1,
    retried_at: "2026-01-01T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<RetryDomainOverview> = {}): RetryDomainOverview {
  return {
    counts: { total_retries: 12, total_jobs: 4 },
    by_status: [
      { status: "queued", jobs: 1 },
      { status: "running", jobs: 0 },
      { status: "succeeded", jobs: 1 },
      { status: "failed", jobs: 2 },
      { status: "canceled", jobs: 0 },
    ],
    by_project: [
      { project_id: PROJECT_B, retries: 2, jobs: 1 },
      { project_id: PROJECT_A, retries: 7, jobs: 2 },
    ],
    recent_retries: [
      recent(),
      recent({
        job_id: "job-bbbb-2222",
        project_id: PROJECT_B,
        project_name: "Trailer",
        operation_id: "video_gen",
        status: "failed",
        attempt: 3,
        retries: 2,
        retried_at: "2026-01-01T00:20:00Z",
      }),
    ],
    newest_retry_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("retryDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit and chip set", () => {
      expect(DEFAULT_RETRY_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
      expect(RETRY_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits an unset project scope and keeps a bounded recent limit", () => {
      expect(buildRetryDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
      expect(buildRetryDomainOverviewOptions(PROJECT_A, 25)).toEqual({
        projectId: PROJECT_A,
        recentLimit: 25,
      });
    });

    it("labels recent-page chips", () => {
      expect(retryDomainOverviewLimitChipLabel(5)).toBe("5");
      expect(retryDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto RetryStats", () => {
      expect(retryDomainOverviewAsStats(overview())).toEqual({
        total_retries: 12,
        total_jobs: 4,
        by_status: overview().by_status,
        by_project: overview().by_project,
        newest_retry_at: "2026-01-01T00:45:00Z",
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope retry total for the feed projection, not the page size", () => {
      const feed = retryDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(12);
      expect(feed.items).toHaveLength(2);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(retryDomainOverviewAsStats().total_retries).toBe(0);
      expect(retryDomainOverviewAsStats().by_status).toEqual([]);
      expect(retryDomainOverviewAsStats().generated_at).toBe("");
      expect(retryDomainOverviewAsFeed().total).toBe(0);
      expect(retryDomainOverviewAsFeed().items).toEqual([]);
    });

    it("zeroes negative or non-finite counts defensively", () => {
      const stats = retryDomainOverviewAsStats({
        ...overview(),
        counts: { total_retries: Number.NaN, total_jobs: -3 },
      });
      expect(stats.total_retries).toBe(0);
      expect(stats.total_jobs).toBe(0);
    });
  });

  describe("stat cards and breakdowns", () => {
    it("appends a recent-page card to the canonical retry stat cards", () => {
      const rows = retryDomainOverviewStatRows(overview(), NOW);
      expect(rows).toHaveLength(5);
      expect(rows.map((row) => row.key)).toEqual([
        "retries",
        "jobs",
        "failed",
        "newest",
        "recent",
      ]);
      expect(rows[0]?.value).toBe("12");
      expect(rows[1]?.value).toBe("4");
      expect(rows[2]?.value).toBe("50%");
      expect(rows[4]?.value).toBe("2");
    });

    it("renders a complete zero-filled status distribution when absent", () => {
      const rows = retryDomainOverviewStatusRows(undefined);
      expect(rows.map((row) => row.status)).toEqual([
        "queued",
        "running",
        "succeeded",
        "failed",
        "canceled",
      ]);
      expect(rows.every((row) => row.jobs === 0 && row.percent === 0)).toBe(true);
    });

    it("uses the canonical busiest-first per-project ordering", () => {
      const rows = retryDomainOverviewProjectRows(overview());
      expect(rows.map((row) => row.projectId)).toEqual([PROJECT_A, PROJECT_B]);
      expect(rows[0]?.retries).toBe(7);
      expect(rows[0]?.percent).toBe(58);
    });

    it("preserves newest-first wire order for recent rows", () => {
      const rows = retryDomainOverviewRecentRows(overview(), NOW);
      expect(rows.map((row) => row.jobId)).toEqual(["job-aaaa-1111", "job-bbbb-2222"]);
      expect(rows[0]?.operationLabel).toBeTruthy();
      expect(rows[0]?.relativeTime).toBe("15 minutes ago");
    });
  });

  describe("summary, labels and empty states", () => {
    it("derives a one-line summary from whole-scope counters", () => {
      expect(retryDomainOverviewSummary(overview())).toBe(
        "12 retries · 4 retried jobs · 50% failed now",
      );
      expect(retryDomainOverviewSummary()).toBe("0 retries · 0 retried jobs · 0% failed now");
    });

    it("derives recency and generated-at labels safely", () => {
      expect(retryDomainOverviewNewestLabel(overview(), NOW)).toBe("15 minutes ago");
      expect(retryDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(retryDomainOverviewNewestLabel()).toBe("");
      expect(retryDomainOverviewGeneratedAtLabel()).toBe("");
    });

    it("detects populated data only for snapshots with accepted retries", () => {
      expect(hasRetryDomainOverviewData(overview())).toBe(true);
      expect(hasRetryDomainOverviewData(overview({ counts: { total_retries: 0, total_jobs: 0 } }))).toBe(
        false,
      );
      expect(hasRetryDomainOverviewData()).toBe(false);
    });

    it("returns scope-aware empty copy", () => {
      expect(retryDomainOverviewEmptyDescription(false)).toContain("every project");
      expect(retryDomainOverviewEmptyDescription(true)).toContain("this project");
    });
  });
});
