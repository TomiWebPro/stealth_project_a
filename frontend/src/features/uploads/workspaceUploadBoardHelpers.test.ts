import { describe, expect, it } from "vitest";
import { UPLOAD_STATUSES } from "../../lib/uploadStats";
import type {
  UploadOverviewCounts,
  WorkspaceUploadBoard,
  WorkspaceUploadRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceUploadBoardOptions,
  hasWorkspaceUploadBoardData,
  WORKSPACE_UPLOAD_BOARD_LIMITS,
  WORKSPACE_UPLOAD_BOARD_STATUS_FILTERS,
  workspaceUploadBoardCountsLabel,
  workspaceUploadBoardEmptyDescription,
  workspaceUploadBoardGeneratedAtLabel,
  workspaceUploadBoardRows,
  workspaceUploadBoardStatusBreakdown,
  workspaceUploadBoardStatusChipLabel,
  workspaceUploadBoardSummary,
} from "./workspaceUploadBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<UploadOverviewCounts> = {}): UploadOverviewCounts {
  return {
    project_tickets: 7,
    project_completed: 3,
    project_bytes_uploaded: 2048,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceUploadRow> = {}): WorkspaceUploadRow {
  return {
    upload_id: "u-1",
    project_id: "p1",
    project_name: "A Short Film",
    filename: "plate.exr",
    content_type: "image/x-exr",
    status: "pending",
    declared_size: 4096,
    size_bytes: 2048,
    bytes_remaining: 2048,
    progress: 0.5,
    expired: false,
    created_at: "2026-11-24T10:00:00.000Z",
    expires_at: "2026-11-25T10:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceUploadBoard> = {}): WorkspaceUploadBoard {
  return {
    uploads: [row()],
    total: 1,
    by_status: [
      { status: "pending", count: 1 },
      { status: "complete", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceUploadBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceUploadBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes status, project and page size through to the hook", () => {
    expect(buildWorkspaceUploadBoardOptions("complete", "p1", 50)).toEqual({
      status: "complete",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical status chips", () => {
    expect(WORKSPACE_UPLOAD_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_UPLOAD_BOARD_STATUS_FILTERS).toEqual([undefined, ...UPLOAD_STATUSES]);
  });
});

describe("workspaceUploadBoardStatusChipLabel", () => {
  it("labels canonical statuses and the unfiltered All chip", () => {
    expect(workspaceUploadBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceUploadBoardStatusChipLabel("pending")).toBe("Pending");
    expect(workspaceUploadBoardStatusChipLabel("complete")).toBe("Complete");
  });
});

describe("workspaceUploadBoardCountsLabel", () => {
  it("summarizes all three canonical overview buckets", () => {
    expect(workspaceUploadBoardCountsLabel(row())).toBe(
      "7 project tickets · 3 completed tickets · 2.0 KB uploaded",
    );
  });

  it("zero-fills a missing row and handles singular/plural forms", () => {
    expect(workspaceUploadBoardCountsLabel(undefined)).toBe(
      "0 project tickets · 0 completed tickets · — uploaded",
    );
    expect(
      workspaceUploadBoardCountsLabel(
        row({
          counts: counts({
            project_tickets: 1,
            project_completed: 1,
            project_bytes_uploaded: 0,
          }),
        }),
      ),
    ).toBe("1 project ticket · 1 completed ticket · 0 B uploaded");
  });
});

describe("workspaceUploadBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceUploadBoardRows(
      board({
        uploads: [
          row(),
          row({
            upload_id: "u-2",
            filename: "render.mov",
            project_name: "  ",
            content_type: "  ",
            status: "complete",
            progress: 2,
            expired: true,
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["u-1", "u-2"]);
    expect(rows[0]).toMatchObject({
      uploadId: "u-1",
      projectId: "p1",
      projectName: "A Short Film",
      filename: "plate.exr",
      contentType: "image/x-exr",
      status: "pending",
      statusLabel: "Pending",
      statusTone: "warning",
      declaredSizeLabel: "4.0 KB",
      sizeLabel: "2.0 KB",
      remainingLabel: "2.0 KB",
      progressPercent: 50,
      progressFraction: 0.5,
      expired: false,
      countsLabel: "7 project tickets · 3 completed tickets · 2.0 KB uploaded",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      projectName: "Unknown project",
      contentType: "Unknown type",
      statusLabel: "Complete",
      statusTone: "success",
      progressPercent: 100,
      progressFraction: 1,
      expired: true,
    });
    expect(workspaceUploadBoardRows(undefined)).toEqual([]);
  });

  it("uses stable fallbacks for blank filenames and clamps invalid progress", () => {
    const rows = workspaceUploadBoardRows(
      board({ uploads: [row({ filename: "  ", progress: -3 })] }),
      NOW_MS,
    );
    expect(rows[0]).toMatchObject({
      filename: "Untitled upload",
      progressPercent: 0,
      progressFraction: 0,
    });
  });
});

describe("workspaceUploadBoardStatusBreakdown", () => {
  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceUploadBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(UPLOAD_STATUSES);
    expect(chips.find((chip) => chip.key === "pending")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "complete")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "complete")?.tone).toBe("success");
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceUploadBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceUploadBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceUploadBoardRows(board());
    expect(workspaceUploadBoardSummary(rows, 9)).toBe(
      "9 upload tickets in scope · latest: plate.exr",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceUploadBoardSummary([], 0)).toBe("No upload tickets");
    expect(workspaceUploadBoardSummary(workspaceUploadBoardRows(board()), 1)).toBe(
      "1 upload ticket in scope · latest: plate.exr",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceUploadBoardData(board())).toBe(true);
    expect(hasWorkspaceUploadBoardData(board({ total: 3, uploads: [] }))).toBe(true);
    expect(hasWorkspaceUploadBoardData(board({ total: 0, uploads: [] }))).toBe(false);
    expect(hasWorkspaceUploadBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceUploadBoardEmptyDescription(false, false)).toContain("as files are staged");
    expect(workspaceUploadBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspaceUploadBoardEmptyDescription(true, false)).toContain("match this status");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceUploadBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceUploadBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceUploadBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
