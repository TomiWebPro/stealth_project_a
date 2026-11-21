import { describe, expect, it } from "vitest";
import type { JobFeedItem, OperationJobFeed, OperationSpec } from "../../lib/types";
import {
  buildOperationJobFeedOptions,
  hasOperationJobFeedData,
  OPERATION_JOB_FEED_LIMITS,
  OPERATION_JOB_FEED_STATUS_FILTERS,
  operationJobFeedEmptyDescription,
  operationJobFeedGeneratedAtLabel,
  operationJobFeedOptionLabel,
  operationJobFeedRows,
  operationJobFeedStatusChipLabel,
  operationJobFeedSummary,
  operationJobFeedTitle,
} from "./operationJobFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function item(overrides: Partial<JobFeedItem> = {}): JobFeedItem {
  return {
    job_id: "job-aaaa-1111",
    project_id: "proj-aaaa-2222",
    project_name: "A Short Film",
    operation_id: "text-to-image",
    status: "running",
    progress: 0.42,
    attempt: 1,
    created_by: "user-aaaa-3333",
    created_at: "2026-01-01T00:45:00Z",
    started_at: "2026-01-01T00:46:00Z",
    finished_at: null,
    ...overrides,
  };
}

function feed(items: readonly JobFeedItem[], total = items.length): OperationJobFeed {
  return {
    operation_id: "text-to-image",
    items: [...items],
    total,
    generated_at: "2026-01-01T00:59:00Z",
  };
}

function operation(overrides: Partial<OperationSpec> = {}): OperationSpec {
  return {
    id: "text-to-image",
    title: "Text to Image",
    description: "Generate an image from a prompt",
    schema_version: "1.0.0",
    ...overrides,
  };
}

describe("buildOperationJobFeedOptions", () => {
  it("omits optional scopes when unscoped", () => {
    expect(buildOperationJobFeedOptions(undefined, undefined, 25)).toEqual({ limit: 25 });
  });

  it("includes the project and status scopes when provided", () => {
    expect(buildOperationJobFeedOptions("proj-aaaa-2222", "failed", 10)).toEqual({
      projectId: "proj-aaaa-2222",
      status: "failed",
      limit: 10,
    });
  });

  it("shares the canonical page sizes and status chips with the job feed", () => {
    expect(OPERATION_JOB_FEED_LIMITS).toEqual([10, 25, 50]);
    expect(OPERATION_JOB_FEED_STATUS_FILTERS).toEqual([
      undefined,
      "queued",
      "running",
      "succeeded",
      "failed",
      "canceled",
    ]);
  });
});

describe("operationJobFeedStatusChipLabel", () => {
  it("labels the unfiltered chip and each canonical status", () => {
    expect(operationJobFeedStatusChipLabel(undefined)).toBe("All");
    expect(operationJobFeedStatusChipLabel("running")).toBe("Running");
    expect(operationJobFeedStatusChipLabel("failed")).toBe("Failed");
  });
});

describe("operationJobFeedOptionLabel / operationJobFeedTitle", () => {
  it("formats picker labels with the canonical operation option helper", () => {
    expect(operationJobFeedOptionLabel(operation())).toBe("Text to Image · text-to-image");
    expect(operationJobFeedOptionLabel(operation({ title: "  " }))).toBe(
      "Untitled operation · text-to-image",
    );
  });

  it("humanizes the selected operation id and tolerates a missing id", () => {
    expect(operationJobFeedTitle("text-to-image")).toBe("Text To Image");
    expect(operationJobFeedTitle("  ")).toBe("Unknown operation");
    expect(operationJobFeedTitle(undefined)).toBe("Unknown operation");
  });
});

describe("operationJobFeedRows", () => {
  it("returns an empty list for an unset or failed feed", () => {
    expect(operationJobFeedRows(undefined, NOW)).toEqual([]);
    expect(
      operationJobFeedRows({ operation_id: "text-to-image", total: 3, generated_at: "x" }, NOW),
    ).toEqual([]);
  });

  it("derives render-ready rows preserving the newest-first wire order", () => {
    const rows = operationJobFeedRows(
      feed([
        item(),
        item({
          job_id: "job-bbbb-2222",
          project_name: "Trailer",
          status: "succeeded",
          progress: 1,
          attempt: 2,
          created_at: "2026-01-01T00:20:00Z",
        }),
      ]),
      NOW,
    );

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.jobId)).toEqual(["job-aaaa-1111", "job-bbbb-2222"]);
    expect(rows[0]).toMatchObject({
      projectId: "proj-aaaa-2222",
      projectName: "A Short Film",
      operationId: "text-to-image",
      status: "running",
      statusLabel: "Running",
      progressPercent: 42,
      attemptLabel: "attempt 1",
    });
    expect(rows[1]).toMatchObject({
      progressPercent: 100,
      attemptLabel: "attempt 2",
      statusLabel: "Succeeded",
    });
  });
});

describe("operationJobFeedSummary", () => {
  it("reports an empty summary for a page with no rows", () => {
    expect(operationJobFeedSummary([], 0)).toBe("No jobs for this operation");
  });

  it("uses the untruncated total and the latest visible row status", () => {
    const rows = operationJobFeedRows(feed([item()], 7), NOW);
    expect(operationJobFeedSummary(rows, 7)).toBe(
      "7 jobs for this operation · latest: Running",
    );
    expect(operationJobFeedSummary(rows, 1)).toBe(
      "1 job for this operation · latest: Running",
    );
  });
});

describe("operationJobFeedGeneratedAtLabel", () => {
  it("formats the generation time relative to now and tolerates missing data", () => {
    expect(operationJobFeedGeneratedAtLabel(feed([]), NOW)).toBe("1 minute ago");
    expect(operationJobFeedGeneratedAtLabel(undefined, NOW)).toBe("");
  });
});

describe("operationJobFeedEmptyDescription", () => {
  it("gives filter-, project- and workspace-aware copy", () => {
    expect(operationJobFeedEmptyDescription(false, true)).toContain("status filter");
    expect(operationJobFeedEmptyDescription(true, false)).toContain("this project");
    expect(operationJobFeedEmptyDescription(false, false)).toContain("this operation");
  });
});

describe("hasOperationJobFeedData", () => {
  it("detects populated, empty and missing feeds", () => {
    expect(hasOperationJobFeedData(feed([item()]))).toBe(true);
    expect(hasOperationJobFeedData(feed([]))).toBe(false);
    expect(hasOperationJobFeedData(undefined)).toBe(false);
    expect(hasOperationJobFeedData({ operation_id: "text-to-image", total: 2, generated_at: "x" })).toBe(
      true,
    );
  });
});
