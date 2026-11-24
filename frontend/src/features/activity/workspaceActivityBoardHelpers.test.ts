import { describe, expect, it } from "vitest";
import type {
  ActivityKindCount,
  ActivityOverviewCounts,
  WorkspaceActivityBoard,
  WorkspaceActivityRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceActivityBoardOptions,
  hasWorkspaceActivityBoardData,
  WORKSPACE_ACTIVITY_BOARD_DEFAULT_LIMIT,
  WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS,
  WORKSPACE_ACTIVITY_BOARD_LIMITS,
  workspaceActivityBoardCountsLabel,
  workspaceActivityBoardEmptyDescription,
  workspaceActivityBoardGeneratedAtLabel,
  workspaceActivityBoardKindBreakdown,
  workspaceActivityBoardRows,
  workspaceActivityBoardSummary,
} from "./workspaceActivityBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const CREATED = "2026-11-24T10:00:00.000Z";

function counts(overrides: Partial<ActivityOverviewCounts> = {}): ActivityOverviewCounts {
  return { total_events: 7, total_participants: 3, workspace_events: 40, ...overrides };
}

function row(overrides: Partial<WorkspaceActivityRow> = {}): WorkspaceActivityRow {
  return {
    id: "job-12345678",
    kind: "job",
    project_id: "project-1",
    project_name: "A Short Film",
    actor_id: "actor-123456",
    label: "Rendered shot",
    detail: "image-to-video completed",
    timestamp: CREATED,
    tone: "success",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceActivityBoard> = {}): WorkspaceActivityBoard {
  const byKind: ActivityKindCount[] = [
    { kind: "asset", count: 4 },
    { kind: "publish", count: 2 },
    { kind: "job", count: 3 },
    { kind: "comment", count: 1 },
  ];
  return {
    activities: [row()],
    total: 10,
    by_kind: byKind,
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceActivityBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceActivityBoardOptions("all")).toEqual({
      limit: WORKSPACE_ACTIVITY_BOARD_DEFAULT_LIMIT,
    });
  });

  it("passes kind, project scope and page size through to the hook", () => {
    expect(buildWorkspaceActivityBoardOptions("job", "project-1", 50)).toEqual({
      kind: "job",
      projectId: "project-1",
      limit: 50,
    });
  });

  it("omits the all-kinds filter and an empty project scope, and offers only endpoint-valid page sizes", () => {
    expect(buildWorkspaceActivityBoardOptions("all", undefined, 10)).toEqual({ limit: 10 });
    expect(WORKSPACE_ACTIVITY_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS", () => {
  it("offers an all chip plus the four canonical activity kinds", () => {
    expect(WORKSPACE_ACTIVITY_BOARD_KIND_FILTERS.map((filter) => filter.value)).toEqual([
      "all",
      "asset",
      "publish",
      "job",
      "comment",
    ]);
  });
});

describe("workspaceActivityBoardCountsLabel", () => {
  it("summarizes both canonical whole-project overview buckets", () => {
    expect(workspaceActivityBoardCountsLabel(row())).toBe("7 events · 3 participants");
  });

  it("zero-fills a missing row and handles singular forms", () => {
    expect(workspaceActivityBoardCountsLabel(undefined)).toBe("0 events · 0 participants");
    expect(
      workspaceActivityBoardCountsLabel(row({ counts: counts({ total_events: 1, total_participants: 1 }) })),
    ).toBe("1 event · 1 participant");
  });
});

describe("workspaceActivityBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceActivityBoardRows(
      board({
        activities: [
          row(),
          row({
            id: "comment-87654321",
            kind: "comment",
            project_name: "  ",
            label: "  ",
            detail: "  ",
            tone: "warning",
            timestamp: "2026-11-23T10:00:00.000Z",
            counts: counts({ total_events: 2, total_participants: 0 }),
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["job-12345678", "comment-87654321"]);
    expect(rows[0]).toMatchObject({
      kind: "job",
      kindLabel: "Job",
      kindTone: "warning",
      tone: "success",
      label: "Rendered shot",
      detail: "image-to-video completed",
      projectName: "A Short Film",
      actorLabel: "actor-123456",
      countsLabel: "7 events · 3 participants",
      relativeTime: formatRelative(CREATED, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      kindLabel: "Comment",
      label: "Activity event",
      detail: "",
      projectName: "Unknown project",
      tone: "warning",
      countsLabel: "2 events · 0 participants",
    });
  });

  it("returns no rows for missing or empty boards", () => {
    expect(workspaceActivityBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceActivityBoardRows(board({ activities: [] }), NOW_MS)).toEqual([]);
  });
});

describe("workspaceActivityBoardKindBreakdown", () => {
  it("returns a complete zero-filled breakdown in canonical kind order", () => {
    expect(
      workspaceActivityBoardKindBreakdown(
        board({
          by_kind: [
            { kind: "comment", count: 1 },
            { kind: "job", count: 3 },
            { kind: "asset", count: 4 },
            { kind: "publish", count: 2 },
          ],
        }),
      ),
    ).toEqual([
      { key: "asset", label: "Asset", count: 4, tone: "accent" },
      { key: "publish", label: "Publish", count: 2, tone: "success" },
      { key: "job", label: "Job", count: 3, tone: "warning" },
      { key: "comment", label: "Comment", count: 1, tone: "info" },
    ]);
  });

  it("drops malformed buckets and zero-fills a missing breakdown", () => {
    expect(
      workspaceActivityBoardKindBreakdown(
        board({ by_kind: [{ kind: "job", count: -4 }, { kind: "comment", count: 0 }] }),
      ),
    ).toMatchObject([
      { key: "asset", count: 0 },
      { key: "publish", count: 0 },
      { key: "job", count: 0 },
      { key: "comment", count: 0 },
    ]);
    expect(workspaceActivityBoardKindBreakdown(board({ by_kind: undefined }))).toHaveLength(4);
    expect(workspaceActivityBoardKindBreakdown(undefined)).toHaveLength(4);
  });
});

describe("workspaceActivityBoardSummary", () => {
  it("uses the untruncated scope total and the first row's identity", () => {
    const rows = workspaceActivityBoardRows(board({ total: 25 }), NOW_MS);
    expect(workspaceActivityBoardSummary(rows, 25)).toBe("25 events in scope · latest: Rendered shot");
  });

  it("falls back to the visible rows and reports no data when empty", () => {
    const rows = workspaceActivityBoardRows(board(), NOW_MS);
    expect(workspaceActivityBoardSummary(rows)).toBe("1 event in scope · latest: Rendered shot");
    expect(workspaceActivityBoardSummary([], 0)).toBe("No workspace activity");
  });
});

describe("hasWorkspaceActivityBoardData", () => {
  it("trusts the whole-scope total even when the page is empty", () => {
    expect(hasWorkspaceActivityBoardData(board({ total: 3, activities: [] }))).toBe(true);
    expect(hasWorkspaceActivityBoardData(board({ total: 0, activities: [] }))).toBe(false);
    expect(hasWorkspaceActivityBoardData(undefined)).toBe(false);
  });
});

describe("workspaceActivityBoardEmptyDescription", () => {
  it("is scope- and filter-aware", () => {
    expect(workspaceActivityBoardEmptyDescription("all", true)).toContain("this project");
    expect(workspaceActivityBoardEmptyDescription("all", false)).toContain("studio works");
    expect(workspaceActivityBoardEmptyDescription("job", false)).toContain("job events");
  });
});

describe("workspaceActivityBoardGeneratedAtLabel", () => {
  it("formats a relative label and tolerates a missing timestamp", () => {
    expect(workspaceActivityBoardGeneratedAtLabel(board(), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
    expect(workspaceActivityBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceActivityBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
