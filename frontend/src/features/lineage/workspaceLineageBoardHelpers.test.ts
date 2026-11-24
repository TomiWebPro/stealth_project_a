import { describe, expect, it } from "vitest";
import { LINEAGE_RELATIONSHIP_TYPES } from "../../lib/lineageStats";
import { DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT } from "../../lib/workspaceLineage";
import type {
  LineageOverviewCounts,
  WorkspaceLineageBoard,
  WorkspaceLineageRow,
} from "../../lib/types";
import {
  buildWorkspaceLineageBoardOptions,
  hasWorkspaceLineageBoardData,
  WORKSPACE_LINEAGE_BOARD_LIMITS,
  workspaceLineageBoardCounts,
  workspaceLineageBoardCountsLabel,
  workspaceLineageBoardEmptyDescription,
  workspaceLineageBoardGeneratedAtLabel,
  workspaceLineageBoardRows,
  workspaceLineageBoardSummary,
  workspaceLineageBoardTypeBreakdown,
} from "./workspaceLineageBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const P1 = "11111111-1111-4111-8111-111111111111";

function counts(overrides: Partial<LineageOverviewCounts> = {}): LineageOverviewCounts {
  return {
    source_upstream: 2,
    source_downstream: 3,
    source_types: 4,
    project_relationships: 5,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceLineageRow> = {}): WorkspaceLineageRow {
  return {
    id: "rel-1",
    from_asset_id: "asset-a",
    to_asset_id: "asset-b",
    from_asset_name: "Concept frame",
    to_asset_name: "Dataset spec",
    from_asset_type: "image",
    to_asset_type: "dataset",
    project_id: P1,
    project_name: "Short film",
    type: "derived_from",
    created_at: "2026-11-24T11:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceLineageBoard> = {}): WorkspaceLineageBoard {
  return {
    relationships: [row()],
    total: 1,
    by_type: [
      { type: "derived_from", count: 3 },
      { type: "variant_of", count: 1 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("workspace lineage board options", () => {
  it("uses the canonical default limit with no scope", () => {
    expect(buildWorkspaceLineageBoardOptions(undefined)).toEqual({
      limit: DEFAULT_WORKSPACE_LINEAGE_BOARD_LIMIT,
    });
  });

  it("forwards an active project scope and page size", () => {
    expect(buildWorkspaceLineageBoardOptions(P1, 50)).toEqual({ projectId: P1, limit: 50 });
  });

  it("offers page sizes within the endpoint's 1..100 bound", () => {
    expect(WORKSPACE_LINEAGE_BOARD_LIMITS.every((n) => n >= 1 && n <= 100)).toBe(true);
  });
});

describe("workspaceLineageBoardCounts", () => {
  it("zero-fills missing or malformed count fields", () => {
    expect(workspaceLineageBoardCounts(undefined)).toEqual({
      source_upstream: 0,
      source_downstream: 0,
      source_types: 0,
      project_relationships: 0,
    });
    expect(workspaceLineageBoardCounts(counts({ source_upstream: -3, source_types: NaN }))).toEqual({
      source_upstream: 0,
      source_downstream: 3,
      source_types: 0,
      project_relationships: 5,
    });
  });

  it("renders the count block as a compact pluralized label", () => {
    expect(workspaceLineageBoardCountsLabel(counts())).toBe(
      "2 upstream · 3 downstream · 4 link types · 5 project links",
    );
    expect(workspaceLineageBoardCountsLabel(counts({ source_upstream: 1, source_types: 1 }))).toBe(
      "1 upstream · 3 downstream · 1 link type · 5 project links",
    );
  });
});

describe("workspaceLineageBoardRows", () => {
  it("returns no rows for an unsettled or empty board", () => {
    expect(workspaceLineageBoardRows(undefined)).toEqual([]);
    expect(workspaceLineageBoardRows(board({ relationships: [] }))).toEqual([]);
  });

  it("derives a render-ready row using the canonical lineage helpers", () => {
    const [model] = workspaceLineageBoardRows(board(), NOW_MS);
    expect(model).toMatchObject({
      id: "rel-1",
      fromAssetName: "Concept frame",
      toAssetName: "Dataset spec",
      hasTarget: true,
      projectName: "Short film",
      type: "derived_from",
      typeLabel: "Derived from",
      typeTone: "info",
      relativeTime: "1 hour ago",
      countsLabel: "2 upstream · 3 downstream · 4 link types · 5 project links",
    });
  });

  it("falls back to stable sentinel names for a missing target and project", () => {
    const [model] = workspaceLineageBoardRows(
      board({ relationships: [row({ to_asset_name: "Unknown asset", project_name: "" })] }),
      NOW_MS,
    );
    expect(model?.toAssetName).toBe("Unknown asset");
    expect(model?.hasTarget).toBe(false);
    expect(model?.projectName).toBe("Unknown project");
  });

  it("drops malformed and duplicate rows while preserving wire order", () => {
    const rows = workspaceLineageBoardRows(
      board({
        relationships: [
          row({ id: "rel-a", from_asset_name: "A" }),
          row({ id: "" }),
          row({ id: "rel-a", from_asset_name: "duplicate" }),
          row({ id: "rel-b", from_asset_name: "B" }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((r) => r.id)).toEqual(["rel-a", "rel-b"]);
    expect(rows.map((r) => r.fromAssetName)).toEqual(["A", "B"]);
  });
});

describe("workspaceLineageBoardTypeBreakdown", () => {
  it("zero-fills every canonical relationship type in canonical order", () => {
    const chips = workspaceLineageBoardTypeBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual([...LINEAGE_RELATIONSHIP_TYPES]);
    const byKey = new Map(chips.map((chip) => [chip.key, chip]));
    expect(byKey.get("derived_from")?.count).toBe(3);
    expect(byKey.get("variant_of")?.count).toBe(1);
    expect(byKey.get("uses_input")?.count).toBe(0);
    expect(byKey.get("related_to")?.count).toBe(0);
    expect(byKey.get("duplicate_of")?.count).toBe(0);
    expect(byKey.get("derived_from")?.label).toBe("Derived from");
    expect(byKey.get("derived_from")?.tone).toBe("info");
  });

  it("is all zeros for an unsettled board", () => {
    expect(workspaceLineageBoardTypeBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("board summary, data detection, empty copy and footer", () => {
  it("summarizes from the untruncated total", () => {
    const rows = workspaceLineageBoardRows(board(), NOW_MS);
    expect(workspaceLineageBoardSummary(rows, 42)).toBe(
      "42 relationships in scope · latest: Concept frame → Dataset spec",
    );
    expect(workspaceLineageBoardSummary([], 0)).toBe("No relationships on the board");
  });

  it("detects data from the total or a populated page only", () => {
    expect(hasWorkspaceLineageBoardData(undefined)).toBe(false);
    expect(hasWorkspaceLineageBoardData(board({ total: 0, relationships: [], by_type: [] }))).toBe(
      false,
    );
    expect(hasWorkspaceLineageBoardData(board({ total: 0 }))).toBe(true);
    expect(hasWorkspaceLineageBoardData(board({ total: 1, relationships: [] }))).toBe(true);
  });

  it("returns scope-aware empty copy", () => {
    expect(workspaceLineageBoardEmptyDescription(true)).toContain("this project");
    expect(workspaceLineageBoardEmptyDescription(false)).toContain("workspace");
  });

  it("formats a relative generated-at footer and tolerates its absence", () => {
    expect(workspaceLineageBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceLineageBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
