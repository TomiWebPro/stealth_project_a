import { describe, expect, it } from "vitest";
import { COMMENT_REFERENCES } from "../../lib/commentStats";
import type {
  CommentOverviewCounts,
  WorkspaceCommentBoard,
  WorkspaceCommentRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceCommentBoardOptions,
  hasWorkspaceCommentBoardData,
  WORKSPACE_COMMENT_BOARD_LIMITS,
  WORKSPACE_COMMENT_BOARD_REFERENCE_FILTERS,
  workspaceCommentBoardCountsLabel,
  workspaceCommentBoardEmptyDescription,
  workspaceCommentBoardGeneratedAtLabel,
  workspaceCommentBoardReferenceBreakdown,
  workspaceCommentBoardReferenceChipLabel,
  workspaceCommentBoardRows,
  workspaceCommentBoardSummary,
} from "./workspaceCommentBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<CommentOverviewCounts> = {}): CommentOverviewCounts {
  return {
    project_comments: 7,
    project_authors: 3,
    project_assets: 2,
    thread_comments: 4,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceCommentRow> = {}): WorkspaceCommentRow {
  return {
    comment_id: "c1",
    project_id: "p1",
    project_name: "A Short Film",
    asset_id: "a1",
    author_id: "u1",
    body: "  Recheck the plate  ",
    created_at: "2026-11-24T10:00:00.000Z",
    reference: "asset",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceCommentBoard> = {}): WorkspaceCommentBoard {
  return {
    comments: [row()],
    total: 1,
    by_reference: [
      { reference: "asset", count: 1 },
      { reference: "project", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceCommentBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceCommentBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes reference, project and page size through to the hook", () => {
    expect(buildWorkspaceCommentBoardOptions("project", "p1", 50)).toEqual({
      reference: "project",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_COMMENT_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_COMMENT_BOARD_REFERENCE_FILTERS).toEqual([undefined, ...COMMENT_REFERENCES]);
  });
});

describe("workspaceCommentBoardReferenceChipLabel", () => {
  it("labels canonical references and the unfiltered All chip", () => {
    expect(workspaceCommentBoardReferenceChipLabel(undefined)).toBe("All");
    expect(workspaceCommentBoardReferenceChipLabel("asset")).toBe("Asset references");
    expect(workspaceCommentBoardReferenceChipLabel("project")).toBe("Project-level");
  });
});

describe("workspaceCommentBoardCountsLabel", () => {
  it("summarizes all four canonical overview buckets", () => {
    expect(workspaceCommentBoardCountsLabel(row())).toBe(
      "7 project comments · 3 authors · 2 assets · 4 thread replies",
    );
  });

  it("zero-fills a missing row and handles singular/plural forms", () => {
    expect(workspaceCommentBoardCountsLabel(undefined)).toBe(
      "0 project comments · 0 authors · 0 assets · 0 thread replies",
    );
    expect(
      workspaceCommentBoardCountsLabel(
        row({ counts: counts({ project_comments: 1, project_authors: 1, project_assets: 1, thread_comments: 1 }) }),
      ),
    ).toBe("1 project comment · 1 author · 1 asset · 1 thread reply");
  });
});

describe("workspaceCommentBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceCommentBoardRows(
      board({ comments: [row(), row({ comment_id: "c2", body: "Second note", reference: "project", asset_id: null })] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["c1", "c2"]);
    expect(rows[0]).toMatchObject({
      commentId: "c1",
      projectId: "p1",
      projectName: "A Short Film",
      assetId: "a1",
      hasAsset: true,
      authorLabel: "Author u1",
      referenceLabel: "Asset reference",
      referenceTone: "accent",
      body: "  Recheck the plate  ",
      bodyPreview: "Recheck the plate",
      countsLabel: "7 project comments · 3 authors · 2 assets · 4 thread replies",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      assetId: null,
      hasAsset: false,
      assetLabel: "",
      referenceLabel: "Project-level",
      referenceTone: "info",
    });
    expect(workspaceCommentBoardRows(undefined)).toEqual([]);
  });

  it("uses stable fallbacks for blank project names and bodies", () => {
    const rows = workspaceCommentBoardRows(
      board({ comments: [row({ project_name: "  ", body: "   ", author_id: "" })] }),
      NOW_MS,
    );
    expect(rows[0]).toMatchObject({
      projectName: "Unknown project",
      bodyPreview: "No comment text",
      authorLabel: "Author",
    });
  });
});

describe("workspaceCommentBoardReferenceBreakdown", () => {
  it("zero-fills every canonical reference in contract order", () => {
    const chips = workspaceCommentBoardReferenceBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(COMMENT_REFERENCES);
    expect(chips.find((chip) => chip.key === "asset")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "project")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "project")?.tone).toBe("info");
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspaceCommentBoardReferenceBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceCommentBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceCommentBoardRows(board());
    expect(workspaceCommentBoardSummary(rows, 9)).toBe(
      "9 comments in scope · latest in A Short Film",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceCommentBoardSummary([], 0)).toBe("No comments");
    expect(workspaceCommentBoardSummary(workspaceCommentBoardRows(board()), 1)).toBe(
      "1 comment in scope · latest in A Short Film",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceCommentBoardData(board())).toBe(true);
    expect(hasWorkspaceCommentBoardData(board({ total: 3, comments: [] }))).toBe(true);
    expect(hasWorkspaceCommentBoardData(board({ total: 0, comments: [] }))).toBe(false);
    expect(hasWorkspaceCommentBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspaceCommentBoardEmptyDescription(false, false)).toContain("as teammates post");
    expect(workspaceCommentBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspaceCommentBoardEmptyDescription(true, false)).toContain("match this reference");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceCommentBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceCommentBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceCommentBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
