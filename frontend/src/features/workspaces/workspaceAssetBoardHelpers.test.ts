import { describe, expect, it } from "vitest";
import { ASSET_STATUSES, ASSET_TYPES } from "../../lib/assetStats";
import type {
  AssetOverviewCounts,
  WorkspaceAssetBoard,
  WorkspaceAssetRow,
} from "../../lib/types";
import {
  buildWorkspaceAssetBoardOptions,
  hasWorkspaceAssetBoardData,
  WORKSPACE_ASSET_BOARD_LIMITS,
  WORKSPACE_ASSET_BOARD_STATUS_FILTERS,
  WORKSPACE_ASSET_BOARD_TYPE_FILTERS,
  workspaceAssetBoardCountsLabel,
  workspaceAssetBoardEmptyDescription,
  workspaceAssetBoardGeneratedAtLabel,
  workspaceAssetBoardPublished,
  workspaceAssetBoardRows,
  workspaceAssetBoardStatusBreakdown,
  workspaceAssetBoardStatusChipLabel,
  workspaceAssetBoardSummary,
  workspaceAssetBoardTypeBreakdown,
  workspaceAssetBoardTypeChipLabel,
  workspaceAssetBoardVersionLabel,
} from "./workspaceAssetBoardHelpers";
import { formatRelative } from "../home/format";

const NOW = "2026-11-23T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<AssetOverviewCounts> = {}): AssetOverviewCounts {
  return {
    versions: 2,
    upstream: 1,
    downstream: 3,
    comments: 4,
    tags: 5,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspaceAssetRow> = {}): WorkspaceAssetRow {
  return {
    asset_id: "a1",
    asset_name: "Hero frame",
    asset_type: "image",
    status: "ready",
    version: 2,
    project_id: "p1",
    project_name: "A Short Film",
    created_at: "2026-11-20T12:00:00.000Z",
    published: true,
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceAssetBoard> = {}): WorkspaceAssetBoard {
  return {
    assets: [row()],
    total: 1,
    by_type: [
      { type: "image", count: 1 },
      { type: "lora", count: 0 },
    ],
    by_status: [
      { status: "ready", count: 1 },
      { status: "deleted", count: 0 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceAssetBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceAssetBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes type, status, project and page size through to the hook", () => {
    expect(buildWorkspaceAssetBoardOptions("image", "ready", "p1", 50)).toEqual({
      type: "image",
      status: "ready",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical filter chips", () => {
    expect(WORKSPACE_ASSET_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_ASSET_BOARD_TYPE_FILTERS).toEqual([undefined, ...ASSET_TYPES]);
    expect(WORKSPACE_ASSET_BOARD_STATUS_FILTERS).toEqual([undefined, ...ASSET_STATUSES]);
  });
});

describe("filter chip labels", () => {
  it("labels canonical types and the unfiltered All chip", () => {
    expect(workspaceAssetBoardTypeChipLabel(undefined)).toBe("All");
    expect(workspaceAssetBoardTypeChipLabel("lora")).toBe("LoRA");
  });

  it("labels canonical statuses and the unfiltered All chip", () => {
    expect(workspaceAssetBoardStatusChipLabel(undefined)).toBe("All");
    expect(workspaceAssetBoardStatusChipLabel("processing")).toBe("Processing");
  });
});

describe("workspaceAssetBoardVersionLabel", () => {
  it("formats a positive integer version", () => {
    expect(workspaceAssetBoardVersionLabel(3)).toBe("v3");
  });

  it("falls back safely for malformed versions", () => {
    expect(workspaceAssetBoardVersionLabel(0)).toBe("v?");
    expect(workspaceAssetBoardVersionLabel(1.5)).toBe("v?");
  });
});

describe("workspaceAssetBoardPublished", () => {
  it("reports a published row with a success tone", () => {
    expect(workspaceAssetBoardPublished(row())).toEqual({
      label: "Published",
      tone: "success",
    });
  });

  it("reports an unpublished or missing row with a neutral tone", () => {
    expect(workspaceAssetBoardPublished(row({ published: false }))).toEqual({
      label: "Unpublished",
      tone: "neutral",
    });
    expect(workspaceAssetBoardPublished(undefined)).toEqual({
      label: "Unpublished",
      tone: "neutral",
    });
  });
});

describe("workspaceAssetBoardCountsLabel", () => {
  it("joins all five canonical overview counts with humanized nouns", () => {
    expect(workspaceAssetBoardCountsLabel(row())).toBe(
      "2 versions · 4 lineage links · 4 comments · 5 tags",
    );
  });

  it("zero-fills a missing row and singularizes one", () => {
    expect(workspaceAssetBoardCountsLabel(undefined)).toBe(
      "0 versions · 0 lineage links · 0 comments · 0 tags",
    );
    expect(
      workspaceAssetBoardCountsLabel(
        row({ counts: counts({ versions: 1, upstream: 0, downstream: 0, comments: 1, tags: 0 }) }),
      ),
    ).toBe("1 version · 0 lineage links · 1 comment · 0 tags");
  });
});

describe("workspaceAssetBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceAssetBoardRows(
      board({ assets: [row(), row({ asset_id: "a2", asset_name: "Second" })] }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["a1", "a2"]);
    expect(rows[0]).toMatchObject({
      assetId: "a1",
      projectId: "p1",
      name: "Hero frame",
      projectName: "A Short Film",
      typeLabel: "Image",
      statusLabel: "Ready",
      versionLabel: "v2",
      published: { label: "Published", tone: "success" },
      timestamp: "2026-11-20T12:00:00.000Z",
      relativeTime: formatRelative("2026-11-20T12:00:00.000Z", NOW_MS),
    });
  });

  it("uses stable fallbacks for blank names and zero-fills an undefined board", () => {
    const rows = workspaceAssetBoardRows(
      board({ assets: [row({ asset_name: "  ", project_name: "" })] }),
      NOW_MS,
    );
    expect(rows[0]?.name).toBe("Unnamed asset");
    expect(rows[0]?.projectName).toBe("Unknown project");
    expect(workspaceAssetBoardRows(undefined)).toEqual([]);
  });
});

describe("breakdowns", () => {
  it("zero-fills every canonical type in contract order", () => {
    const chips = workspaceAssetBoardTypeBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(ASSET_TYPES);
    expect(chips.find((chip) => chip.key === "image")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "lora")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "lora")?.label).toBe("LoRA");
  });

  it("zero-fills every canonical status in contract order", () => {
    const chips = workspaceAssetBoardStatusBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(ASSET_STATUSES);
    expect(chips.find((chip) => chip.key === "ready")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "deleted")?.count).toBe(0);
  });

  it("returns zero-filled breakdowns for a missing board", () => {
    expect(workspaceAssetBoardTypeBreakdown(undefined).every((chip) => chip.count === 0)).toBe(true);
    expect(workspaceAssetBoardStatusBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspaceAssetBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspaceAssetBoardRows(board());
    expect(workspaceAssetBoardSummary(rows, 9)).toBe(
      "9 assets in scope · 1/1 published · latest: Hero frame",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspaceAssetBoardSummary([], 0)).toBe("No assets");
    expect(workspaceAssetBoardSummary(workspaceAssetBoardRows(board()), 1)).toBe(
      "1 asset in scope · 1/1 published · latest: Hero frame",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspaceAssetBoardData(board())).toBe(true);
    expect(hasWorkspaceAssetBoardData(board({ total: 3, assets: [] }))).toBe(true);
    expect(hasWorkspaceAssetBoardData(board({ total: 0, assets: [] }))).toBe(false);
    expect(hasWorkspaceAssetBoardData(undefined)).toBe(false);
  });

  it("offers filter-aware empty copy", () => {
    expect(workspaceAssetBoardEmptyDescription(false)).toContain("as they are registered");
    expect(workspaceAssetBoardEmptyDescription(true)).toContain("match these filters");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspaceAssetBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceAssetBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceAssetBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
