import { describe, expect, it } from "vitest";
import { JOB_STATUSES } from "../../lib/retryStats";
import { DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT } from "../../lib/workspaceRetries";
import type {
  RetryOverviewCounts,
  WorkspaceRetryBoard,
  WorkspaceRetryRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceRetryBoardOptions,
  hasWorkspaceRetryBoardData,
  WORKSPACE_RETRY_BOARD_LIMITS,
  WORKSPACE_RETRY_BOARD_STATUS_FILTERS,
  workspaceRetryBoardAttemptLabel,
  workspaceRetryBoardCountsLabel,
  workspaceRetryBoardEmptyDescription,
  workspaceRetryBoardGeneratedAtLabel,
  workspaceRetryBoardRetriesLabel,
  workspaceRetryBoardRows,
  workspaceRetryBoardStatusBreakdown,
  workspaceRetryBoardStatusChipLabel,
  workspaceRetryBoardSummary,
} from "./workspaceRetryBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<RetryOverviewCounts> = {}): RetryOverviewCounts {
  return { project_retries: 2, project_jobs: 5, total_retries: 7, ...overrides };
}

function row(overrides: Partial<WorkspaceRetryRow> = {}): WorkspaceRetryRow {
  return {
    job_id: "j1",
    project_id: "p1",
    project_name: "A Short Film",
    operation_id: "dataset-prep",
    status: "running",
    attempt: 2,
    retries: 1,
    retried_at: "2026-11-24T10:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceRetryBoard> = {}): WorkspaceRetryBoard {
  return {
    retries: [row()],
    total: 1,
    by_status: [
      { status: "running", jobs: 1 },
      { status: "failed", jobs: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceRetryBoardOptions", () => {
  it("uses the unfiltered default page size from the transport contract", () => {
    expect(buildWorkspaceRetryBoardOptions()).toEqual({
      limit: DEFAULT_WORKSPACE_RETRIES_BOARD_LIMIT,
    });
  });

  it("passes status, project and page size through to the hook", () => {
    expect(buildWorkspaceRetryBoardOptions("failed", "p1", 50)).toEqual({
      status: "failed",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_RETRY_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_RETRY_BOARD_STATUS_FILTERS).toEqual([undefined, ...JOB_STATUSES]);
  });
});

describe("filter chip labels", () => {
  it("labels canonical statuses and the unfiltered All chip", () => {
    expect(workspaceRetryBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceRetryBoardStatusChipLabel("running")).toBe("Running");
    expect(workspaceRetryBoardStatusChipLabel("succeeded")).toBe("Succeeded");
  });
});

describe("workspaceRetryBoardRetriesLabel", () => {
  it("humanizes singular and plural retry counts", () => {
    expect(workspaceRetryBoardRetriesLabel(1)).toBe("1 retry");
    expect(workspaceRetryBoardRetriesLabel(3)).toBe("3 retries");
  });

  it("zero-fills malformed values", () => {
    expect(workspaceRetryBoardRetriesLabel(0)).toBe("0 retries");
    expect(workspaceRetryBoardRetriesLabel(Number.NaN)).toBe("0 retries");
  });
});

describe("workspaceRetryBoardAttemptLabel", () => {
  it("formats a positive integer attempt", () => {
    expect(workspaceRetryBoardAttemptLabel(3)).toBe("attempt 3");
  });

  it("falls back safely for malformed attempts", () => {
    expect(workspaceRetryBoardAttemptLabel(0)).toBe("attempt ?");
    expect(workspaceRetryBoardAttemptLabel(1.5)).toBe("attempt 1");
  });
});

describe("workspaceRetryBoardCountsLabel", () => {
  it("joins the canonical overview counts with humanized nouns", () => {
    expect(workspaceRetryBoardCountsLabel(counts())).toBe(
      "2 retries · 5 project jobs · 7 total retries",
    );
  });

  it("zero-fills a missing row", () => {
    expect(workspaceRetryBoardCountsLabel(undefined)).toBe(
      "0 retries · 0 project jobs · 0 total retries",
    );
  });
});

describe("workspaceRetryBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceRetryBoardRows(
      board({ retries: [row(), row({ job_id: "j2", operation_id: "shot-video" })] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["j1", "j2"]);
    expect(rows[0]).toMatchObject({
      jobId: "j1",
      projectId: "p1",
      projectName: "A Short Film",
      operationId: "dataset-prep",
      operationLabel: "Dataset Prep",
      status: "running",
      statusLabel: "Running",
      statusTone: "info",
      attemptLabel: "attempt 2",
      retriesLabel: "1 retry",
      countsLabel: "2 retries · 5 project jobs · 7 total retries",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
  });

  it("uses stable fallbacks for blank names and zero-fills an undefined board", () => {
    const rows = workspaceRetryBoardRows(board({ retries: [row({ project_name: "  " })] }), NOW_MS);
    expect(rows[0]?.projectName).toBe("Unknown project");
    expect(workspaceRetryBoardRows(undefined)).toEqual([]);
  });
});

describe("workspaceRetryBoardStatusBreakdown", () => {
  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceRetryBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(JOB_STATUSES);
    expect(chips.find((chip) => chip.key === "running")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "failed")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceRetryBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceRetryBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceRetryBoardRows(board());
    expect(workspaceRetryBoardSummary(rows, 9)).toBe("9 retries in scope · latest: Dataset Prep");
  });

  it("handles empty and singular cases", () => {
    expect(workspaceRetryBoardSummary([], 0)).toBe("No retried jobs");
    expect(workspaceRetryBoardSummary(workspaceRetryBoardRows(board()), 1)).toBe(
      "1 retry in scope · latest: Dataset Prep",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceRetryBoardData(board())).toBe(true);
    expect(hasWorkspaceRetryBoardData(board({ total: 3, retries: [] }))).toBe(true);
    expect(hasWorkspaceRetryBoardData(board({ total: 0, retries: [] }))).toBe(false);
    expect(hasWorkspaceRetryBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceRetryBoardEmptyDescription(false, false)).toContain("across the studio");
    expect(workspaceRetryBoardEmptyDescription(false, true)).toContain("in this project");
    expect(workspaceRetryBoardEmptyDescription(true, false)).toContain("match this status");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceRetryBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceRetryBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceRetryBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
