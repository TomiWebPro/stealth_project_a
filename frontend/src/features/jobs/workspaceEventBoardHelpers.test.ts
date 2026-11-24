import { describe, expect, it } from "vitest";
import { JOB_EVENT_TYPES } from "../../lib/eventStats";
import type {
  EventOverviewCounts,
  WorkspaceEventBoard,
  WorkspaceEventRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceEventBoardOptions,
  hasWorkspaceEventBoardData,
  WORKSPACE_EVENT_BOARD_LIMITS,
  WORKSPACE_EVENT_BOARD_TYPE_FILTERS,
  workspaceEventBoardCountsLabel,
  workspaceEventBoardEmptyDescription,
  workspaceEventBoardGeneratedAtLabel,
  workspaceEventBoardMessage,
  workspaceEventBoardRows,
  workspaceEventBoardSummary,
  workspaceEventBoardTypeBreakdown,
  workspaceEventBoardTypeChipLabel,
} from "./workspaceEventBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const EVENT_TIME = "2026-11-24T10:00:00.000Z";

function counts(overrides: Partial<EventOverviewCounts> = {}): EventOverviewCounts {
  return {
    total: 12,
    by_type: [
      { type: "status", count: 8 },
      { type: "error", count: 2 },
    ],
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceEventRow> = {}): WorkspaceEventRow {
  return {
    job_id: "00000000-0000-4000-8000-000000000001",
    seq: 3,
    type: "status",
    operation_id: "image-to-video",
    project_id: "00000000-0000-4000-8000-000000000002",
    project_name: "A Short Film",
    status: "running",
    progress: 0.5,
    message: "  generating   frames  ",
    asset_id: null,
    error: null,
    timestamp: EVENT_TIME,
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceEventBoard> = {}): WorkspaceEventBoard {
  return {
    events: [row()],
    total: 1,
    by_type: [{ type: "status", count: 1 }],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceEventBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceEventBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes type, project and page size through to the hook", () => {
    expect(buildWorkspaceEventBoardOptions("error", "p1", 50)).toEqual({
      type: "error",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical type chips", () => {
    expect(WORKSPACE_EVENT_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_EVENT_BOARD_TYPE_FILTERS).toEqual([undefined, ...JOB_EVENT_TYPES]);
  });
});

describe("workspaceEventBoardTypeChipLabel", () => {
  it("labels canonical types and the unfiltered All chip", () => {
    expect(workspaceEventBoardTypeChipLabel(undefined)).toBe("All");
    expect(workspaceEventBoardTypeChipLabel("status")).toBe("Status");
    expect(workspaceEventBoardTypeChipLabel("intermediate")).toBe("Intermediate");
  });
});

describe("workspaceEventBoardCountsLabel", () => {
  it("summarizes both canonical whole-job buckets", () => {
    expect(workspaceEventBoardCountsLabel(row())).toBe("12 events in job · 2 errors");
  });

  it("zero-fills a missing row and handles singular forms", () => {
    expect(workspaceEventBoardCountsLabel(undefined)).toBe("0 events in job · 0 errors");
    expect(
      workspaceEventBoardCountsLabel(
        row({
          counts: counts({
            total: 1,
            by_type: [{ type: "error", count: 1 }],
          }),
        }),
      ),
    ).toBe("1 event in job · 1 error");
  });
});

describe("workspaceEventBoardMessage", () => {
  it("normalizes the message and prefers it over the error text", () => {
    expect(workspaceEventBoardMessage(row())).toBe("generating frames");
    expect(
      workspaceEventBoardMessage(
        row({ message: "  ", error: { code: "E", message: " boom \n again " } }),
      ),
    ).toBe("boom again");
  });

  it("truncates long messages and returns an empty string when absent", () => {
    expect(workspaceEventBoardMessage(row({ message: "x".repeat(50) }), 10)).toBe("xxxxxxxxx…");
    expect(workspaceEventBoardMessage(row({ message: null, error: null }))).toBe("");
  });
});

describe("workspaceEventBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceEventBoardRows(
      board({
        events: [
          row(),
          row({
            job_id: "00000000-0000-4000-8000-000000000003",
            seq: 4,
            type: "result",
            operation_id: "dataset-prep",
            project_name: "  ",
            status: "succeeded",
            progress: 1,
            message: "done",
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual([
      "00000000-0000-4000-8000-000000000001:3",
      "00000000-0000-4000-8000-000000000003:4",
    ]);
    expect(rows[0]).toMatchObject({
      jobLabel: "00000000…",
      seq: 3,
      typeLabel: "Status",
      tone: "info",
      operationLabel: "Image To Video",
      projectName: "A Short Film",
      statusLabel: "Running",
      statusTone: "info",
      progressPercent: 50,
      message: "generating frames",
      countsLabel: "12 events in job · 2 errors",
      timestamp: EVENT_TIME,
      relativeTime: formatRelative(EVENT_TIME, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      typeLabel: "Result",
      tone: "success",
      operationLabel: "Dataset Prep",
      projectName: "Unknown project",
      statusLabel: "Succeeded",
      progressPercent: 100,
    });
    expect(workspaceEventBoardRows(undefined)).toEqual([]);
  });

  it("uses stable fallbacks for missing status and non-finite progress", () => {
    const rows = workspaceEventBoardRows(
      board({ events: [row({ status: null, progress: Number.NaN })] }),
      NOW_MS,
    );
    expect(rows[0]).toMatchObject({ statusLabel: "", statusTone: undefined, progressPercent: null });
  });
});

describe("workspaceEventBoardTypeBreakdown", () => {
  it("zero-fills every canonical event type in contract order", () => {
    const chips = workspaceEventBoardTypeBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(JOB_EVENT_TYPES);
    expect(chips.find((chip) => chip.key === "status")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "error")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "status")?.tone).toBe("info");
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceEventBoardTypeBreakdown(undefined).every((chip) => chip.count === 0)).toBe(true);
  });
});

describe("workspaceEventBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceEventBoardRows(board());
    expect(workspaceEventBoardSummary(rows, 9)).toBe("9 events in scope · latest: Status");
  });

  it("handles empty and singular cases", () => {
    expect(workspaceEventBoardSummary([], 0)).toBe("No events");
    expect(workspaceEventBoardSummary(workspaceEventBoardRows(board()), 1)).toBe(
      "1 event in scope · latest: Status",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceEventBoardData(board())).toBe(true);
    expect(hasWorkspaceEventBoardData(board({ total: 3, events: [] }))).toBe(true);
    expect(hasWorkspaceEventBoardData(board({ total: 0, events: [] }))).toBe(false);
    expect(hasWorkspaceEventBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceEventBoardEmptyDescription(false, false)).toContain("Job events");
    expect(workspaceEventBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspaceEventBoardEmptyDescription(true, false)).toContain("match this type");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceEventBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceEventBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceEventBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
