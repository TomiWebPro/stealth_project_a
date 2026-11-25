import { describe, expect, it } from "vitest";
import type { TimelineOverviewCounts, WorkspaceTimelineBoard, WorkspaceTimelineRow } from "../../lib/types";
import { formatRelative } from "../home/format";
import { TIMELINE_KIND_LABELS } from "./timelineHelpers";
import { TIMELINE_STAT_KIND_ORDER } from "./timelineStatsHelpers";
import {
  buildWorkspaceTimelineBoardOptions,
  hasWorkspaceTimelineBoardData,
  WORKSPACE_TIMELINE_BOARD_DEFAULT_LIMIT,
  WORKSPACE_TIMELINE_BOARD_KIND_FILTERS,
  WORKSPACE_TIMELINE_BOARD_LIMITS,
  workspaceTimelineBoardCountsLabel,
  workspaceTimelineBoardEmptyDescription,
  workspaceTimelineBoardGeneratedAtLabel,
  workspaceTimelineBoardKindBreakdown,
  workspaceTimelineBoardRows,
  workspaceTimelineBoardSummary,
} from "./workspaceTimelineBoardHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const OCCURRED = "2026-11-25T10:00:00.000Z";
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const ENTRY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function counts(overrides: Partial<TimelineOverviewCounts> = {}): TimelineOverviewCounts {
  return {
    project_entries: 7,
    project_kinds: 4,
    workspace_entries: 40,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceTimelineRow> = {}): WorkspaceTimelineRow {
  return {
    kind: "asset",
    entry_id: ENTRY_ID,
    project_id: PROJECT_ID,
    project_name: "A Short Film",
    occurred_at: OCCURRED,
    label: "Concept frame",
    detail: "Design pass",
    tone: "info",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceTimelineBoard> = {}): WorkspaceTimelineBoard {
  return {
    entries: [row()],
    total: 10,
    by_kind: [
      { kind: "project", count: 1 },
      { kind: "asset", count: 6 },
      { kind: "job", count: 3 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceTimelineBoardOptions", () => {
  it("uses the endpoint's unfiltered default limit", () => {
    expect(buildWorkspaceTimelineBoardOptions("all")).toEqual({ limit: WORKSPACE_TIMELINE_BOARD_DEFAULT_LIMIT });
    expect(WORKSPACE_TIMELINE_BOARD_DEFAULT_LIMIT).toBe(50);
  });

  it("passes kind, project scope and page size through to the hook", () => {
    expect(buildWorkspaceTimelineBoardOptions("job", PROJECT_ID, 25)).toEqual({
      kind: "job",
      projectId: PROJECT_ID,
      limit: 25,
    });
  });

  it("omits an empty scope and offers only endpoint-valid page sizes", () => {
    expect(buildWorkspaceTimelineBoardOptions("all", undefined, 10)).toEqual({ limit: 10 });
    expect(WORKSPACE_TIMELINE_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("board filters", () => {
  it("offers an all chip plus the seven canonical timeline kinds", () => {
    expect(WORKSPACE_TIMELINE_BOARD_KIND_FILTERS.map((filter) => filter.value)).toEqual([
      "all",
      ...TIMELINE_STAT_KIND_ORDER,
    ]);
  });
});

describe("workspaceTimelineBoardCountsLabel", () => {
  it("summarizes all canonical whole-project overview buckets", () => {
    expect(workspaceTimelineBoardCountsLabel(row())).toBe(
      "7 entries in project · 4 kinds active · 40 entries workspace",
    );
  });

  it("zero-fills a missing row and handles singular/irregular forms", () => {
    expect(workspaceTimelineBoardCountsLabel(undefined)).toBe(
      "0 entries in project · 0 kinds active · 0 entries workspace",
    );
    expect(
      workspaceTimelineBoardCountsLabel(
        row({ counts: counts({ project_entries: 1, project_kinds: 1, workspace_entries: 1 }) }),
      ),
    ).toBe("1 entry in project · 1 kind active · 1 entry workspace");
  });
});

describe("workspaceTimelineBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const otherId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const rows = workspaceTimelineBoardRows(
      board({
        entries: [
          row(),
          row({
            kind: "project",
            entry_id: otherId,
            project_name: "  ",
            detail: "  ",
            tone: undefined,
            project_id: undefined,
            occurred_at: "2026-11-24T10:00:00.000Z",
            counts: counts({ project_entries: 2, project_kinds: 1, workspace_entries: 9 }),
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.key)).toEqual([`asset:${ENTRY_ID}`, `project:${otherId}`]);
    expect(rows[0]).toMatchObject({
      entryId: ENTRY_ID,
      kind: "asset",
      kindLabel: TIMELINE_KIND_LABELS.asset,
      projectId: PROJECT_ID,
      projectName: "A Short Film",
      label: "Concept frame",
      detail: "Design pass",
      hasDetail: true,
      countsLabel: "7 entries in project · 4 kinds active · 40 entries workspace",
      occurredAt: OCCURRED,
      relativeTime: formatRelative(OCCURRED, NOW_MS),
      navigation: { route: "assets", params: { assetId: ENTRY_ID }, assetsProjectId: PROJECT_ID },
    });
    expect(rows[1]).toMatchObject({
      projectName: "Unknown project",
      kindLabel: TIMELINE_KIND_LABELS.project,
      hasDetail: false,
      navigation: { route: "projects", params: { projectId: otherId } },
    });
  });

  it("returns no rows for missing or empty boards", () => {
    expect(workspaceTimelineBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceTimelineBoardRows(board({ entries: [] }), NOW_MS)).toEqual([]);
  });

  it("deep-links non-entity kinds to their owning project", () => {
    const rows = workspaceTimelineBoardRows(
      board({ entries: [row({ kind: "job", entry_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" })] }),
      NOW_MS,
    );
    expect(rows[0]?.navigation).toEqual({ route: "projects", params: { projectId: PROJECT_ID } });
  });
});

describe("workspaceTimelineBoardKindBreakdown", () => {
  it("returns a complete zero-filled breakdown in canonical kind order", () => {
    const rows = workspaceTimelineBoardKindBreakdown(board());
    expect(rows.map((item) => item.kind)).toEqual(TIMELINE_STAT_KIND_ORDER);
    expect(rows.find((item) => item.kind === "asset")).toMatchObject({
      label: TIMELINE_KIND_LABELS.asset,
      count: 6,
      percent: 60,
    });
    expect(rows.find((item) => item.kind === "upload")).toMatchObject({ count: 0, percent: 0 });
  });

  it("drops malformed buckets and zero-fills a missing breakdown", () => {
    expect(
      workspaceTimelineBoardKindBreakdown(
        board({ by_kind: [{ kind: "asset", count: -4 }, { kind: "job", count: 0 }] }),
      ).map((item) => item.count),
    ).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(workspaceTimelineBoardKindBreakdown(board({ by_kind: undefined }))).toHaveLength(7);
    expect(workspaceTimelineBoardKindBreakdown(undefined)).toHaveLength(7);
  });
});

describe("workspaceTimelineBoardSummary", () => {
  it("uses the untruncated scope total and the first row's project", () => {
    const rows = workspaceTimelineBoardRows(board({ total: 25 }), NOW_MS);
    expect(workspaceTimelineBoardSummary(rows, 25)).toBe("25 entries in scope · latest in A Short Film");
  });

  it("falls back to the visible rows and reports no data when empty", () => {
    const rows = workspaceTimelineBoardRows(board(), NOW_MS);
    expect(workspaceTimelineBoardSummary(rows)).toBe("1 entry in scope · latest in A Short Film");
    expect(workspaceTimelineBoardSummary([], 0)).toBe("No timeline entries");
  });
});

describe("hasWorkspaceTimelineBoardData", () => {
  it("trusts the whole-scope total even when the page is empty", () => {
    expect(hasWorkspaceTimelineBoardData(board({ total: 3, entries: [] }))).toBe(true);
    expect(hasWorkspaceTimelineBoardData(board({ total: 0, entries: [] }))).toBe(false);
    expect(hasWorkspaceTimelineBoardData(undefined)).toBe(false);
  });
});

describe("workspaceTimelineBoardEmptyDescription", () => {
  it("is scope- and filter-aware", () => {
    expect(workspaceTimelineBoardEmptyDescription(undefined, true)).toContain("in this project");
    expect(workspaceTimelineBoardEmptyDescription(undefined, false)).toContain("across the workspace");
    expect(workspaceTimelineBoardEmptyDescription("job", false)).toContain("job entries");
  });
});

describe("workspaceTimelineBoardGeneratedAtLabel", () => {
  it("formats a relative label and tolerates a missing timestamp", () => {
    expect(workspaceTimelineBoardGeneratedAtLabel(board(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceTimelineBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceTimelineBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
