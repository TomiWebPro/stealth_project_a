import { describe, expect, it } from "vitest";
import { DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT } from "../../lib/workspacePipelines";
import type { PipelineStats, WorkspacePipelineBoard, WorkspacePipelineRow } from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspacePipelineBoardOptions,
  hasWorkspacePipelineBoardData,
  WORKSPACE_PIPELINE_BOARD_LIMITS,
  workspacePipelineBoardAsStats,
  workspacePipelineBoardEmptyDescription,
  workspacePipelineBoardGeneratedAtLabel,
  workspacePipelineBoardKindRows,
  workspacePipelineBoardProjectRows,
  workspacePipelineBoardRows,
  workspacePipelineBoardSummary,
} from "./workspacePipelineBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";

function row(overrides: Partial<WorkspacePipelineRow> = {}): WorkspacePipelineRow {
  return {
    chain_id: "chain-loRA-1",
    project_id: "project-a-12345678",
    project_name: "Project Alpha",
    kind: "training",
    created_by: "user-1",
    created_at: "2026-11-24T11:55:00.000Z",
    counts: { jobs: 3, assets: 2 },
    ...overrides,
  };
}

function board(overrides: Partial<WorkspacePipelineBoard> = {}): WorkspacePipelineBoard {
  return {
    chains: [row()],
    total: 4,
    by_kind: [
      { kind: "training", chains: 3, jobs: 9, assets: 6 },
      { kind: "shot", chains: 1, jobs: 2, assets: 1 },
    ],
    by_project: [
      { project_id: "project-a-12345678", chains: 3 },
      { project_id: "project-b-87654321", chains: 1 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspacePipelineBoardOptions", () => {
  it("uses the transport default page size when unscoped", () => {
    expect(buildWorkspacePipelineBoardOptions(undefined)).toEqual({
      limit: DEFAULT_WORKSPACE_PIPELINES_BOARD_LIMIT,
    });
  });

  it("passes a trimmed project id and explicit page size through to the hook", () => {
    expect(buildWorkspacePipelineBoardOptions("  project-a  ", 50)).toEqual({
      projectId: "project-a",
      limit: 50,
    });
  });

  it("drops a blank project id", () => {
    expect(buildWorkspacePipelineBoardOptions("   ", 10)).toEqual({ limit: 10 });
  });

  it("offers page sizes inside the endpoint's 1..100 bound", () => {
    expect(WORKSPACE_PIPELINE_BOARD_LIMITS).toEqual([10, 20, 50]);
    expect(WORKSPACE_PIPELINE_BOARD_LIMITS.every((value) => value >= 1 && value <= 100)).toBe(true);
  });
});

describe("workspacePipelineBoardRows", () => {
  it("returns no rows for a missing snapshot", () => {
    expect(workspacePipelineBoardRows(undefined, Date.parse(NOW))).toEqual([]);
  });

  it("derives canonical identity, kind badge, counts and recency from a board row", () => {
    const rows = workspacePipelineBoardRows(board(), Date.parse(NOW));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: "chain-loRA-1",
      chainIdLabel: "chain-lo…",
      kindLabel: "Training",
      kindTone: "warning",
      projectName: "Project Alpha",
      projectIdLabel: "project-…",
      createdByLabel: "user-1",
      createdLabel: formatRelative("2026-11-24T11:55:00.000Z", Date.parse(NOW)),
      countsLabel: "3 jobs · 2 assets",
      jobs: 3,
      assets: 2,
      timestamp: "2026-11-24T11:55:00.000Z",
    });
  });

  it("skips malformed and duplicate ids and zero-fills missing fields", () => {
    const rows = workspacePipelineBoardRows(
      board({
        chains: [
          row(),
          row(),
          row({ chain_id: "" }),
          row({ chain_id: undefined as unknown as string }),
          row({
            chain_id: "chain-2",
            project_name: undefined as unknown as string,
            counts: undefined as unknown as WorkspacePipelineRow["counts"],
          }),
        ],
      }),
      Date.parse(NOW),
    );
    expect(rows.map((entry) => entry.id)).toEqual(["chain-loRA-1", "chain-2"]);
    expect(rows[1]).toMatchObject({
      projectName: "Unknown project",
      countsLabel: "0 jobs · 0 assets",
      jobs: 0,
      assets: 0,
    });
  });

  it("pluralizes a single job and asset correctly", () => {
    const rows = workspacePipelineBoardRows(
      board({ chains: [row({ counts: { jobs: 1, assets: 1 } })] }),
      Date.parse(NOW),
    );
    expect(rows[0]?.countsLabel).toBe("1 job · 1 asset");
  });
});

describe("workspacePipelineBoardAsStats", () => {
  it("zero-fills a missing board into a render-safe stats snapshot", () => {
    expect(workspacePipelineBoardAsStats()).toEqual<PipelineStats>({
      total_chains: 0,
      total_jobs: 0,
      total_assets: 0,
      by_kind: [],
      by_project: [],
      newest_chain_at: null,
      generated_at: "",
    });
  });

  it("projects the whole-scope total, breakdowns and generated-at", () => {
    expect(workspacePipelineBoardAsStats(board())).toMatchObject({
      total_chains: 4,
      by_kind: board().by_kind,
      by_project: board().by_project,
      generated_at: NOW,
    });
  });
});

describe("workspacePipelineBoard breakdowns", () => {
  it("keeps the canonical zero-filled training/shot/splat order with shares", () => {
    const kinds = workspacePipelineBoardKindRows(board());
    expect(kinds.map((entry) => entry.kind)).toEqual(["training", "shot", "splat"]);
    expect(kinds[0]).toMatchObject({ chains: 3, jobs: 9, assets: 6, percent: 75 });
    expect(kinds[1]).toMatchObject({ chains: 1, percent: 25 });
    expect(kinds[2]).toMatchObject({ chains: 0, percent: 0 });
  });

  it("zero-fills all kinds for an empty board", () => {
    expect(workspacePipelineBoardKindRows().map((entry) => [entry.kind, entry.chains])).toEqual([
      ["training", 0],
      ["shot", 0],
      ["splat", 0],
    ]);
  });

  it("sorts per-project chains count-descending and caps at the requested limit", () => {
    const projects = workspacePipelineBoardProjectRows(board(), 1);
    expect(projects).toHaveLength(1);
    expect(projects[0]).toMatchObject({
      projectId: "project-a-12345678",
      chains: 3,
      percent: 75,
    });
    expect(workspacePipelineBoardProjectRows(board()).map((entry) => entry.projectId)).toEqual([
      "project-a-12345678",
      "project-b-87654321",
    ]);
  });
});

describe("board state helpers", () => {
  it("detects populated snapshots and empty/missing ones", () => {
    expect(hasWorkspacePipelineBoardData(board())).toBe(true);
    expect(hasWorkspacePipelineBoardData(board({ chains: [], total: 0 }))).toBe(false);
    expect(hasWorkspacePipelineBoardData(undefined)).toBe(false);
  });

  it("derives a scope-aware header summary", () => {
    const rows = workspacePipelineBoardRows(board(), Date.parse(NOW));
    expect(workspacePipelineBoardSummary(rows, board().total)).toBe(
      "4 chains in scope · latest: Training in Project Alpha",
    );
    expect(workspacePipelineBoardSummary([], 0)).toBe("No pipeline chains on the board");
  });

  it("uses a slightly different empty description for project scope", () => {
    expect(workspacePipelineBoardEmptyDescription(false)).toContain("across the workspace");
    expect(workspacePipelineBoardEmptyDescription(true)).toContain("in this project");
  });

  it("derives a relative generated-at footer, empty when missing", () => {
    expect(workspacePipelineBoardGeneratedAtLabel(board(), Date.parse(NOW))).toBe(
      formatRelative(NOW, Date.parse(NOW)),
    );
    expect(workspacePipelineBoardGeneratedAtLabel(undefined, Date.parse(NOW))).toBe("");
  });
});
