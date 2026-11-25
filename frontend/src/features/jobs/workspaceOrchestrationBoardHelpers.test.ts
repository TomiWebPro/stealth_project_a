import { describe, expect, it } from "vitest";
import type { WorkspaceOrchestrationBoard, WorkspaceOrchestrationRow } from "../../lib/types";
import { formatRelative } from "../home/format";
import { ORCHESTRATION_FEED_KIND_FILTERS } from "./orchestrationFeedHelpers";
import {
  buildWorkspaceOrchestrationBoardOptions,
  hasWorkspaceOrchestrationBoardData,
  WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT,
  WORKSPACE_ORCHESTRATION_BOARD_KIND_FILTERS,
  WORKSPACE_ORCHESTRATION_BOARD_LIMITS,
  workspaceOrchestrationBoardCountsLabel,
  workspaceOrchestrationBoardEmptyDescription,
  workspaceOrchestrationBoardGeneratedAtLabel,
  workspaceOrchestrationBoardKindChipLabel,
  workspaceOrchestrationBoardRows,
  workspaceOrchestrationBoardStageBreakdown,
  workspaceOrchestrationBoardSummary,
} from "./workspaceOrchestrationBoardHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const CREATED = "2026-11-25T10:00:00.000Z";
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const PLAN_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const RUN_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function planRow(overrides: Partial<WorkspaceOrchestrationRow> = {}): WorkspaceOrchestrationRow {
  return {
    id: PLAN_ID,
    kind: "plan",
    plan_id: PLAN_ID,
    run_id: null,
    project_id: PROJECT_ID,
    project_name: "A Short Film",
    goal: "Prep the dataset",
    stage: null,
    created_at: CREATED,
    plan_counts: { steps: 7, runs: 4, jobs_linked: 2 },
    run_counts: null,
    ...overrides,
  };
}

function runRow(overrides: Partial<WorkspaceOrchestrationRow> = {}): WorkspaceOrchestrationRow {
  return {
    id: RUN_ID,
    kind: "run",
    plan_id: PLAN_ID,
    run_id: RUN_ID,
    project_id: PROJECT_ID,
    project_name: "  ",
    goal: null,
    stage: "await",
    created_at: "2026-11-24T10:00:00.000Z",
    plan_counts: null,
    run_counts: { jobs_linked: 3, jobs_resolved: 2, plan_steps: 7 },
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceOrchestrationBoard> = {}): WorkspaceOrchestrationBoard {
  return {
    entries: [planRow()],
    total: 10,
    by_stage: [
      { stage: "plan", count: 2 },
      { stage: "await", count: 3 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceOrchestrationBoardOptions", () => {
  it("uses the endpoint's unfiltered default limit", () => {
    expect(buildWorkspaceOrchestrationBoardOptions(undefined, undefined)).toEqual({
      limit: WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT,
    });
    expect(WORKSPACE_ORCHESTRATION_BOARD_DEFAULT_LIMIT).toBe(50);
  });

  it("passes kind, project scope and page size through to the hook", () => {
    expect(buildWorkspaceOrchestrationBoardOptions("run", PROJECT_ID, 25)).toEqual({
      kind: "run",
      projectId: PROJECT_ID,
      limit: 25,
    });
  });

  it("omits an empty scope and offers only endpoint-valid page sizes", () => {
    expect(buildWorkspaceOrchestrationBoardOptions(undefined, undefined, 10)).toEqual({ limit: 10 });
    expect(WORKSPACE_ORCHESTRATION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("board filters", () => {
  it("offers the all chip plus the two canonical orchestration kinds", () => {
    expect(WORKSPACE_ORCHESTRATION_BOARD_KIND_FILTERS).toEqual(ORCHESTRATION_FEED_KIND_FILTERS);
    expect(workspaceOrchestrationBoardKindChipLabel(undefined)).toBe("All");
    expect(workspaceOrchestrationBoardKindChipLabel("plan")).toBe("Plans");
    expect(workspaceOrchestrationBoardKindChipLabel("run")).toBe("Runs");
  });
});

describe("workspaceOrchestrationBoardCountsLabel", () => {
  it("summarizes a plan's whole-entry overview counts", () => {
    expect(workspaceOrchestrationBoardCountsLabel(planRow())).toBe("7 steps · 4 runs · 2 jobs linked");
  });

  it("summarizes a run's whole-entry overview counts", () => {
    expect(workspaceOrchestrationBoardCountsLabel(runRow())).toBe(
      "3 jobs linked · 2 jobs resolved · 7 plan steps",
    );
  });

  it("zero-fills a missing row and handles singular forms", () => {
    expect(workspaceOrchestrationBoardCountsLabel(undefined)).toBe("0 steps · 0 runs · 0 jobs linked");
    expect(
      workspaceOrchestrationBoardCountsLabel(
        planRow({ plan_counts: { steps: 1, runs: 1, jobs_linked: 1 } }),
      ),
    ).toBe("1 step · 1 run · 1 job linked");
  });
});

describe("workspaceOrchestrationBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceOrchestrationBoardRows(
      board({ entries: [planRow(), runRow()] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.entryId)).toEqual([PLAN_ID, RUN_ID]);
    expect(rows[0]).toMatchObject({
      id: PLAN_ID,
      shortId: "aaaaaaaa…",
      kind: "plan",
      kindLabel: "Plan",
      projectId: PROJECT_ID,
      projectName: "A Short Film",
      detailLabel: "Prep the dataset",
      stageLabel: "",
      countsLabel: "7 steps · 2 jobs",
      boardCountsLabel: "7 steps · 4 runs · 2 jobs linked",
      timestamp: CREATED,
      relativeTime: formatRelative(CREATED, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      id: RUN_ID,
      kind: "run",
      kindLabel: "Run",
      projectName: "Unknown project",
      detailLabel: "Await",
      stageLabel: "Await",
      boardCountsLabel: "3 jobs linked · 2 jobs resolved · 7 plan steps",
    });
  });

  it("returns no rows for missing or empty boards", () => {
    expect(workspaceOrchestrationBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceOrchestrationBoardRows(board({ entries: [] }), NOW_MS)).toEqual([]);
  });
});

describe("workspaceOrchestrationBoardStageBreakdown", () => {
  it("returns a complete zero-filled breakdown in canonical stage order", () => {
    const rows = workspaceOrchestrationBoardStageBreakdown(board());
    expect(rows.map((item) => item.stage)).toEqual([
      "plan",
      "resolve",
      "submit",
      "await",
      "collect",
      "done",
    ]);
    expect(rows.find((item) => item.stage === "plan")).toMatchObject({ count: 2 });
    expect(rows.find((item) => item.stage === "await")).toMatchObject({ count: 3 });
    expect(rows.find((item) => item.stage === "resolve")).toMatchObject({ count: 0, percent: 0 });
  });

  it("zero-fills a missing breakdown and drops malformed buckets", () => {
    expect(workspaceOrchestrationBoardStageBreakdown(undefined)).toHaveLength(6);
    expect(
      workspaceOrchestrationBoardStageBreakdown(
        board({ by_stage: [{ stage: "plan", count: -3 }] }),
      ).every((row) => row.count === 0),
    ).toBe(true);
  });
});

describe("workspaceOrchestrationBoardSummary", () => {
  it("uses the untruncated scope total and the first row's project", () => {
    const rows = workspaceOrchestrationBoardRows(board({ total: 25 }), NOW_MS);
    expect(workspaceOrchestrationBoardSummary(rows, 25)).toBe(
      "25 items · latest: Plan in A Short Film",
    );
  });

  it("falls back to the visible rows and reports no data when empty", () => {
    const rows = workspaceOrchestrationBoardRows(board(), NOW_MS);
    expect(workspaceOrchestrationBoardSummary(rows)).toBe("1 item · latest: Plan in A Short Film");
    expect(workspaceOrchestrationBoardSummary([], 0)).toBe("No orchestration activity");
  });
});

describe("hasWorkspaceOrchestrationBoardData", () => {
  it("trusts the whole-scope total even when the page is empty", () => {
    expect(hasWorkspaceOrchestrationBoardData(board({ total: 3, entries: [] }))).toBe(true);
    expect(hasWorkspaceOrchestrationBoardData(board({ total: 0, entries: [] }))).toBe(false);
    expect(hasWorkspaceOrchestrationBoardData(undefined)).toBe(false);
  });
});

describe("workspaceOrchestrationBoardEmptyDescription", () => {
  it("is scope- and filter-aware", () => {
    expect(workspaceOrchestrationBoardEmptyDescription(undefined, true)).toContain("this project");
    expect(workspaceOrchestrationBoardEmptyDescription(undefined, false)).toContain("workspace");
    expect(workspaceOrchestrationBoardEmptyDescription("run", false)).toContain("filters");
  });
});

describe("workspaceOrchestrationBoardGeneratedAtLabel", () => {
  it("formats a relative label and tolerates a missing timestamp", () => {
    expect(workspaceOrchestrationBoardGeneratedAtLabel(board(), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
    expect(workspaceOrchestrationBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceOrchestrationBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
