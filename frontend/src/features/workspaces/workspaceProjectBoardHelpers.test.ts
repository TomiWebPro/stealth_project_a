import { describe, expect, it } from "vitest";
import type {
  ProjectOverviewCounts,
  WorkspaceProjectBoard,
  WorkspaceProjectRow,
} from "../../lib/types";
import {
  buildWorkspaceProjectBoardOptions,
  hasWorkspaceProjectBoardData,
  WORKSPACE_PROJECT_BOARD_LIMITS,
  WORKSPACE_PROJECT_BOARD_STATUS_FILTERS,
  workspaceProjectBoardCountsLabel,
  workspaceProjectBoardDetailLabel,
  workspaceProjectBoardEmptyDescription,
  workspaceProjectBoardGeneratedAtLabel,
  workspaceProjectBoardLifecycleBreakdown,
  workspaceProjectBoardLifecycleLabel,
  workspaceProjectBoardLifecycleTone,
  workspaceProjectBoardReadiness,
  workspaceProjectBoardRows,
  workspaceProjectBoardStatusChipLabel,
  workspaceProjectBoardSummary,
} from "./workspaceProjectBoardHelpers";

const NOW = "2026-11-23T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<ProjectOverviewCounts> = {}): ProjectOverviewCounts {
  return {
    assets: 4,
    conversations: 2,
    jobs: 3,
    comments: 1,
    publishes: 1,
    versions: 5,
    collaborators: 2,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceProjectRow> = {}): WorkspaceProjectRow {
  return {
    project_id: "p1",
    project_name: "A Short Film",
    lifecycle: "active",
    created_at: "2026-11-22T12:00:00.000Z",
    counts: counts(),
    ready: true,
    issues: [],
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceProjectBoard> = {}): WorkspaceProjectBoard {
  return {
    projects: [row()],
    total: 1,
    by_lifecycle: [
      { lifecycle: "active", count: 1 },
      { lifecycle: "archived", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceProjectBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceProjectBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes a lifecycle filter and explicit page size through to the hook", () => {
    expect(buildWorkspaceProjectBoardOptions("archived", 50)).toEqual({
      status: "archived",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and lifecycle chips", () => {
    expect(WORKSPACE_PROJECT_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_PROJECT_BOARD_STATUS_FILTERS).toEqual([undefined, "active", "archived"]);
  });
});

describe("lifecycle display", () => {
  it("labels and tones each canonical lifecycle", () => {
    expect(workspaceProjectBoardLifecycleLabel("active")).toBe("Active");
    expect(workspaceProjectBoardLifecycleLabel("archived")).toBe("Archived");
    expect(workspaceProjectBoardLifecycleTone("active")).toBe("success");
    expect(workspaceProjectBoardLifecycleTone("archived")).toBe("neutral");
  });

  it("labels the unfiltered chip as All", () => {
    expect(workspaceProjectBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceProjectBoardStatusChipLabel("active")).toBe("Active");
  });
});

describe("workspaceProjectBoardReadiness", () => {
  it("reports a ready project with a passing hint", () => {
    expect(workspaceProjectBoardReadiness(row())).toEqual({
      label: "Ready",
      tone: "success",
      issuesLabel: "All checks passed",
    });
  });

  it("humanizes backend issue codes for an unready project", () => {
    const model = workspaceProjectBoardReadiness(
      row({ ready: false, issues: ["failed_jobs_present", "no_available_provider"] }),
    );
    expect(model.label).toBe("Attention");
    expect(model.tone).toBe("warning");
    expect(model.issuesLabel).toBe("failed jobs present · no available provider");
  });

  it("falls back to safe copy when an unready project has no issue codes", () => {
    const model = workspaceProjectBoardReadiness(row({ ready: false, issues: [] }));
    expect(model.issuesLabel).toBe("Health checks flagged issues for this project");
  });

  it("tolerates a missing row", () => {
    expect(workspaceProjectBoardReadiness(undefined).label).toBe("Unknown");
  });
});

describe("count labels", () => {
  it("renders the primary cross-domain counts with pluralization", () => {
    expect(workspaceProjectBoardCountsLabel(row({ counts: counts() }))).toBe(
      "4 assets · 3 jobs · 1 comment · 2 collaborators",
    );
  });

  it("renders the secondary conversation/publish/version counts", () => {
    expect(workspaceProjectBoardDetailLabel(row({ counts: counts() }))).toBe(
      "2 conversations · 1 publish · 5 versions",
    );
  });

  it("zero-fills a row without counts", () => {
    expect(workspaceProjectBoardCountsLabel(row({ counts: undefined }))).toBe(
      "0 assets · 0 jobs · 0 comments · 0 collaborators",
    );
    expect(workspaceProjectBoardDetailLabel(undefined)).toBe(
      "0 conversations · 0 publishes · 0 versions",
    );
  });
});

describe("workspaceProjectBoardRows", () => {
  it("returns no rows for an empty or missing board", () => {
    expect(workspaceProjectBoardRows(undefined)).toEqual([]);
    expect(workspaceProjectBoardRows(board({ projects: [] }))).toEqual([]);
  });

  it("maps rows in wire order with derived display values", () => {
    const rows = workspaceProjectBoardRows(
      board({
        projects: [
          row({ project_id: "p2", project_name: "  Later Film  ", lifecycle: "archived" }),
          row({ project_id: "p1", created_at: "2026-11-23T11:00:00.000Z" }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.projectId)).toEqual(["p2", "p1"]);
    expect(rows[0]?.name).toBe("Later Film");
    expect(rows[0]?.lifecycleLabel).toBe("Archived");
    expect(rows[0]?.lifecycleTone).toBe("neutral");
    expect(rows[0]?.relativeTime).toBe("yesterday");
    expect(rows[1]?.readiness.label).toBe("Ready");
    expect(rows[1]?.countsLabel).toContain("4 assets");
  });

  it("falls back to a friendly name for a blank project name", () => {
    const rows = workspaceProjectBoardRows(board({ projects: [row({ project_name: "  " })] }));
    expect(rows[0]?.name).toBe("Unnamed project");
  });
});

describe("workspaceProjectBoardLifecycleBreakdown", () => {
  it("zero-fills both lifecycles when buckets are missing", () => {
    expect(workspaceProjectBoardLifecycleBreakdown(board({ by_lifecycle: undefined }))).toEqual([
      { key: "active", label: "Active", count: 0, tone: "success" },
      { key: "archived", label: "Archived", count: 0, tone: "neutral" },
    ]);
  });

  it("reads counts from the whole-scope buckets in canonical order", () => {
    const chips = workspaceProjectBoardLifecycleBreakdown(
      board({
        by_lifecycle: [
          { lifecycle: "archived", count: 3 },
          { lifecycle: "active", count: 7 },
        ],
      }),
    );
    expect(chips.map((chip) => [chip.key, chip.count])).toEqual([
      ["active", 7],
      ["archived", 3],
    ]);
  });

  it("clamps malformed negative counts to zero", () => {
    const chips = workspaceProjectBoardLifecycleBreakdown(
      board({ by_lifecycle: [{ lifecycle: "active", count: -2 }] }),
    );
    expect(chips[0]?.count).toBe(0);
  });
});

describe("board summary and empty states", () => {
  it("summarizes empty and populated boards", () => {
    expect(workspaceProjectBoardSummary([], 0)).toBe("No projects");
    const rows = workspaceProjectBoardRows(board(), NOW_MS);
    expect(workspaceProjectBoardSummary(rows, 12)).toBe(
      "12 projects in scope · 1/1 ready · latest: A Short Film",
    );
  });

  it("detects data from either the whole-scope total or the page", () => {
    expect(hasWorkspaceProjectBoardData(undefined)).toBe(false);
    expect(hasWorkspaceProjectBoardData(board({ projects: [], total: 0 }))).toBe(false);
    expect(hasWorkspaceProjectBoardData(board({ projects: [], total: 4 }))).toBe(true);
    expect(hasWorkspaceProjectBoardData(board({ projects: [row()], total: 1 }))).toBe(true);
  });

  it("gives filter-aware empty copy", () => {
    expect(workspaceProjectBoardEmptyDescription(false)).toContain("as they are created");
    expect(workspaceProjectBoardEmptyDescription(true)).toContain("lifecycle filter");
  });

  it("formats a generated-at footer and tolerates a missing timestamp", () => {
    expect(workspaceProjectBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceProjectBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
  });
});
