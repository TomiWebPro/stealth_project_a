import { describe, expect, it } from "vitest";
import { buildCollaborationSignalKey } from "../../lib/collaborationOverview";
import type {
  CollaborationOverviewCounts,
  PresenceStateCount,
  WorkspaceCollaborationBoard,
  WorkspaceCollaborationRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceCollaborationBoardOptions,
  hasWorkspaceCollaborationBoardData,
  WORKSPACE_COLLABORATION_BOARD_DEFAULT_LIMIT,
  WORKSPACE_COLLABORATION_BOARD_LIMITS,
  WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS,
  workspaceCollaborationBoardCountsLabel,
  workspaceCollaborationBoardEmptyDescription,
  workspaceCollaborationBoardGeneratedAtLabel,
  workspaceCollaborationBoardRows,
  workspaceCollaborationBoardStateBreakdown,
  workspaceCollaborationBoardSummary,
} from "./workspaceCollaborationBoardHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const OCCURRED = "2026-11-25T10:00:00.000Z";
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";

function counts(overrides: Partial<CollaborationOverviewCounts> = {}): CollaborationOverviewCounts {
  return {
    project_signals: 7,
    project_presence: 4,
    project_comments: 3,
    project_participants: 3,
    workspace_signals: 40,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceCollaborationRow> = {}): WorkspaceCollaborationRow {
  return {
    signal_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    signal: "presence",
    project_id: PROJECT_ID,
    project_name: "A Short Film",
    actor_id: "actor-123456",
    state: "online",
    body: null,
    asset_id: null,
    occurred_at: OCCURRED,
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceCollaborationBoard> = {}): WorkspaceCollaborationBoard {
  const byState: PresenceStateCount[] = [
    { state: "online", count: 4 },
    { state: "away", count: 2 },
    { state: "offline", count: 1 },
  ];
  return {
    signals: [row()],
    total: 10,
    by_state: byState,
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceCollaborationBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceCollaborationBoardOptions(undefined)).toEqual({
      limit: WORKSPACE_COLLABORATION_BOARD_DEFAULT_LIMIT,
    });
  });

  it("passes signal, project scope and page size through to the hook", () => {
    expect(buildWorkspaceCollaborationBoardOptions("comment", PROJECT_ID, 50)).toEqual({
      signal: "comment",
      projectId: PROJECT_ID,
      limit: 50,
    });
  });

  it("omits an empty scope and offers only endpoint-valid page sizes", () => {
    expect(buildWorkspaceCollaborationBoardOptions(undefined, undefined, 10)).toEqual({ limit: 10 });
    expect(WORKSPACE_COLLABORATION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS", () => {
  it("offers an all chip plus the two canonical collaboration signals", () => {
    expect(WORKSPACE_COLLABORATION_BOARD_SIGNAL_FILTERS).toEqual([undefined, "presence", "comment"]);
  });
});

describe("workspaceCollaborationBoardCountsLabel", () => {
  it("summarizes all canonical whole-project overview buckets", () => {
    expect(workspaceCollaborationBoardCountsLabel(row())).toBe(
      "7 signals in project · 3 participants · 40 signals workspace",
    );
  });

  it("zero-fills a missing row and handles singular forms", () => {
    expect(workspaceCollaborationBoardCountsLabel(undefined)).toBe(
      "0 signals in project · 0 participants · 0 signals workspace",
    );
    expect(
      workspaceCollaborationBoardCountsLabel(
        row({
          counts: counts({
            project_signals: 1,
            project_participants: 1,
            workspace_signals: 1,
          }),
        }),
      ),
    ).toBe("1 signal in project · 1 participant · 1 signal workspace");
  });
});

describe("workspaceCollaborationBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const commentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const rows = workspaceCollaborationBoardRows(
      board({
        signals: [
          row(),
          row({
            signal_id: commentId,
            signal: "comment",
            state: undefined,
            body: "  Ship the first  ",
            project_name: "  ",
            actor_id: "",
            occurred_at: "2026-11-24T10:00:00.000Z",
            counts: counts({ project_signals: 2, project_participants: 0, workspace_signals: 9 }),
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual([
      buildCollaborationSignalKey("presence", PROJECT_ID, row().signal_id),
      buildCollaborationSignalKey("comment", PROJECT_ID, commentId),
    ]);
    expect(rows[0]).toMatchObject({
      signal: "presence",
      signalLabel: "Presence",
      signalTone: "info",
      projectName: "A Short Film",
      actorLabel: "Actor actor-12…",
      hasState: true,
      stateLabel: "Online",
      stateTone: "success",
      detail: "Online",
      countsLabel: "7 signals in project · 3 participants · 40 signals workspace",
      relativeTime: formatRelative(OCCURRED, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      signal: "comment",
      signalLabel: "Comment",
      signalTone: "accent",
      detail: "Ship the first",
      hasState: false,
      stateLabel: "",
      stateTone: "neutral",
      projectName: "Unknown project",
      actorLabel: "Actor",
      countsLabel: "2 signals in project · 0 participants · 9 signals workspace",
    });
  });

  it("returns no rows for missing or empty boards", () => {
    expect(workspaceCollaborationBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceCollaborationBoardRows(board({ signals: [] }), NOW_MS)).toEqual([]);
  });

  it("renders a comment without a body as a bounded empty preview", () => {
    const rows = workspaceCollaborationBoardRows(board({ signals: [row({ signal: "comment", body: "  " })] }), NOW_MS);
    expect(rows[0]?.detail).toBe("No comment text");
    expect(rows[0]?.hasDetail).toBe(true);
  });
});

describe("workspaceCollaborationBoardStateBreakdown", () => {
  it("returns a complete zero-filled breakdown in canonical state order", () => {
    expect(workspaceCollaborationBoardStateBreakdown(board())).toEqual([
      { state: "online", label: "Online", count: 4, fraction: 4 / 7, percent: 57, tone: "success" },
      { state: "away", label: "Away", count: 2, fraction: 2 / 7, percent: 29, tone: "warning" },
      { state: "offline", label: "Offline", count: 1, fraction: 1 / 7, percent: 14, tone: "neutral" },
    ]);
  });

  it("drops malformed buckets and zero-fills a missing breakdown", () => {
    expect(
      workspaceCollaborationBoardStateBreakdown(
        board({ by_state: [{ state: "online", count: -4 }, { state: "away", count: 0 }] }),
      ),
    ).toMatchObject([
      { state: "online", count: 0 },
      { state: "away", count: 0 },
      { state: "offline", count: 0 },
    ]);
    expect(workspaceCollaborationBoardStateBreakdown(board({ by_state: undefined }))).toHaveLength(3);
    expect(workspaceCollaborationBoardStateBreakdown(undefined)).toHaveLength(3);
  });
});

describe("workspaceCollaborationBoardSummary", () => {
  it("uses the untruncated scope total and the first row's project", () => {
    const rows = workspaceCollaborationBoardRows(board({ total: 25 }), NOW_MS);
    expect(workspaceCollaborationBoardSummary(rows, 25)).toBe(
      "25 signals in scope · latest in A Short Film",
    );
  });

  it("falls back to the visible rows and reports no data when empty", () => {
    const rows = workspaceCollaborationBoardRows(board(), NOW_MS);
    expect(workspaceCollaborationBoardSummary(rows)).toBe("1 signal in scope · latest in A Short Film");
    expect(workspaceCollaborationBoardSummary([], 0)).toBe("No collaboration signals");
  });
});

describe("hasWorkspaceCollaborationBoardData", () => {
  it("trusts the whole-scope total even when the page is empty", () => {
    expect(hasWorkspaceCollaborationBoardData(board({ total: 3, signals: [] }))).toBe(true);
    expect(hasWorkspaceCollaborationBoardData(board({ total: 0, signals: [] }))).toBe(false);
    expect(hasWorkspaceCollaborationBoardData(undefined)).toBe(false);
  });
});

describe("workspaceCollaborationBoardEmptyDescription", () => {
  it("is scope- and filter-aware", () => {
    expect(workspaceCollaborationBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspaceCollaborationBoardEmptyDescription(false, false)).toContain("teammates interact");
    expect(workspaceCollaborationBoardEmptyDescription(true, false)).toContain("different signal");
  });
});

describe("workspaceCollaborationBoardGeneratedAtLabel", () => {
  it("formats a relative label and tolerates a missing timestamp", () => {
    expect(workspaceCollaborationBoardGeneratedAtLabel(board(), NOW_MS)).toBe(formatRelative(NOW, NOW_MS));
    expect(workspaceCollaborationBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceCollaborationBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
