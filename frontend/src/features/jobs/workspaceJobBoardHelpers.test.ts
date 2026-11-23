import { describe, expect, it } from "vitest";
import { JOB_STATUSES } from "../../lib/jobStats";
import type {
  JobOverviewCounts,
  WorkspaceJobBoard,
  WorkspaceJobRow,
} from "../../lib/types";
import {
  buildWorkspaceJobBoardOptions,
  hasWorkspaceJobBoardData,
  WORKSPACE_JOB_BOARD_LIMITS,
  WORKSPACE_JOB_BOARD_STATUS_FILTERS,
  workspaceJobBoardAttemptLabel,
  workspaceJobBoardCountsLabel,
  workspaceJobBoardEmptyDescription,
  workspaceJobBoardErrorExcerpt,
  workspaceJobBoardGeneratedAtLabel,
  workspaceJobBoardProgressPercent,
  workspaceJobBoardRows,
  workspaceJobBoardStatusBreakdown,
  workspaceJobBoardStatusChipLabel,
  workspaceJobBoardSummary,
} from "./workspaceJobBoardHelpers";
import { formatRelative } from "../home/format";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<JobOverviewCounts> = {}): JobOverviewCounts {
  return { events: 4, retries: 1, ...overrides };
}

function row(overrides: Partial<WorkspaceJobRow> = {}): WorkspaceJobRow {
  return {
    job_id: "j1",
    project_id: "p1",
    project_name: "A Short Film",
    operation_id: "dataset-prep",
    status: "running",
    progress: 0.42,
    attempt: 2,
    created_by: "u1",
    created_at: "2026-11-24T10:00:00.000Z",
    started_at: "2026-11-24T10:01:00.000Z",
    finished_at: null,
    result: null,
    error: null,
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceJobBoard> = {}): WorkspaceJobBoard {
  return {
    jobs: [row()],
    total: 1,
    by_status: [
      { status: "running", count: 1 },
      { status: "failed", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceJobBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceJobBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes status, project and page size through to the hook", () => {
    expect(buildWorkspaceJobBoardOptions("failed", "p1", 50)).toEqual({
      status: "failed",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_JOB_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_JOB_BOARD_STATUS_FILTERS).toEqual([undefined, ...JOB_STATUSES]);
  });
});

describe("filter chip labels", () => {
  it("labels canonical statuses and the unfiltered All chip", () => {
    expect(workspaceJobBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceJobBoardStatusChipLabel("running")).toBe("Running");
    expect(workspaceJobBoardStatusChipLabel("succeeded")).toBe("Succeeded");
  });
});

describe("workspaceJobBoardProgressPercent", () => {
  it("formats a 0..1 progress value as a rounded percentage", () => {
    expect(workspaceJobBoardProgressPercent(0.42)).toBe(42);
    expect(workspaceJobBoardProgressPercent(1)).toBe(100);
  });

  it("clamps out-of-range and malformed values safely", () => {
    expect(workspaceJobBoardProgressPercent(-0.2)).toBe(0);
    expect(workspaceJobBoardProgressPercent(2)).toBe(100);
    expect(workspaceJobBoardProgressPercent(Number.NaN)).toBe(0);
  });
});

describe("workspaceJobBoardAttemptLabel", () => {
  it("formats a positive integer attempt", () => {
    expect(workspaceJobBoardAttemptLabel(3)).toBe("attempt 3");
  });

  it("falls back safely for malformed attempts and mirrors the canonical job feed", () => {
    expect(workspaceJobBoardAttemptLabel(0)).toBe("attempt ?");
    expect(workspaceJobBoardAttemptLabel(1.5)).toBe("attempt 1");
  });
});

describe("workspaceJobBoardCountsLabel", () => {
  it("joins the canonical overview counts with humanized nouns", () => {
    expect(workspaceJobBoardCountsLabel(counts())).toBe("4 events · 1 retry");
  });

  it("zero-fills a missing row", () => {
    expect(workspaceJobBoardCountsLabel(undefined)).toBe("0 events · 0 retries");
  });
});

describe("workspaceJobBoardErrorExcerpt", () => {
  it("returns the trimmed error message for a failed row", () => {
    expect(workspaceJobBoardErrorExcerpt(row({ error: { code: "E", message: "  boom  " } }))).toBe(
      "boom",
    );
  });

  it("returns an empty string for healthy or missing rows", () => {
    expect(workspaceJobBoardErrorExcerpt(row())).toBe("");
    expect(workspaceJobBoardErrorExcerpt(undefined)).toBe("");
  });
});

describe("workspaceJobBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceJobBoardRows(
      board({ jobs: [row(), row({ job_id: "j2", operation_id: "shot-video" })] }),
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
      progressPercent: 42,
      attemptLabel: "attempt 2",
      countsLabel: "4 events · 1 retry",
      errorExcerpt: "",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
  });

  it("uses stable fallbacks for blank names and zero-fills an undefined board", () => {
    const rows = workspaceJobBoardRows(board({ jobs: [row({ project_name: "  " })] }), NOW_MS);
    expect(rows[0]?.projectName).toBe("Unknown project");
    expect(workspaceJobBoardRows(undefined)).toEqual([]);
  });
});

describe("workspaceJobBoardStatusBreakdown", () => {
  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceJobBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(JOB_STATUSES);
    expect(chips.find((chip) => chip.key === "running")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "failed")?.count).toBe(0);
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceJobBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(true);
  });
});

describe("workspaceJobBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceJobBoardRows(board());
    expect(workspaceJobBoardSummary(rows, 9)).toBe("9 jobs in scope · latest: Dataset Prep");
  });

  it("handles empty and singular cases", () => {
    expect(workspaceJobBoardSummary([], 0)).toBe("No jobs");
    expect(workspaceJobBoardSummary(workspaceJobBoardRows(board()), 1)).toBe(
      "1 job in scope · latest: Dataset Prep",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceJobBoardData(board())).toBe(true);
    expect(hasWorkspaceJobBoardData(board({ total: 3, jobs: [] }))).toBe(true);
    expect(hasWorkspaceJobBoardData(board({ total: 0, jobs: [] }))).toBe(false);
    expect(hasWorkspaceJobBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceJobBoardEmptyDescription(false, false)).toContain("as work is submitted");
    expect(workspaceJobBoardEmptyDescription(false, true)).toContain("in this project");
    expect(workspaceJobBoardEmptyDescription(true, false)).toContain("match this status");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceJobBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceJobBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceJobBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
