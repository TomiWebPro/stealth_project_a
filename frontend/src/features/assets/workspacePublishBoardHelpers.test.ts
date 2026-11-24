import { describe, expect, it } from "vitest";
import { ASSET_TYPES } from "../../lib/assetStats";
import type {
  PublishOverviewCounts,
  WorkspacePublishBoard,
  WorkspacePublishRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspacePublishBoardOptions,
  hasWorkspacePublishBoardData,
  WORKSPACE_PUBLISH_BOARD_LIMITS,
  WORKSPACE_PUBLISH_BOARD_TYPE_FILTERS,
  workspacePublishBoardCountsLabel,
  workspacePublishBoardEmptyDescription,
  workspacePublishBoardGeneratedAtLabel,
  workspacePublishBoardRows,
  workspacePublishBoardSummary,
  workspacePublishBoardTypeBreakdown,
  workspacePublishBoardTypeChipLabel,
} from "./workspacePublishBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<PublishOverviewCounts> = {}): PublishOverviewCounts {
  return {
    project_published: 7,
    project_bytes: 2048,
    total_published: 9,
    ...overrides,
  };
}

function row(overrides: Partial<WorkspacePublishRow> = {}): WorkspacePublishRow {
  return {
    asset_id: "a-1",
    asset_name: "hero.png",
    asset_type: "image",
    project_id: "p1",
    project_name: "A Short Film",
    version: 2,
    size_bytes: 4096,
    published_at: "2026-11-24T10:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspacePublishBoard> = {}): WorkspacePublishBoard {
  return {
    publishes: [row()],
    total: 1,
    by_type: [{ type: "image", count: 1 }],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspacePublishBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspacePublishBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes type, project and page size through to the hook", () => {
    expect(buildWorkspacePublishBoardOptions("image", "p1", 50)).toEqual({
      type: "image",
      projectId: "p1",
      limit: 50,
    });
  });

  it("offers only endpoint-valid page sizes and canonical type chips", () => {
    expect(WORKSPACE_PUBLISH_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
    expect(WORKSPACE_PUBLISH_BOARD_TYPE_FILTERS).toEqual([undefined, ...ASSET_TYPES]);
  });
});

describe("workspacePublishBoardTypeChipLabel", () => {
  it("labels canonical types and the unfiltered All chip", () => {
    expect(workspacePublishBoardTypeChipLabel(undefined)).toBe("All");
    expect(workspacePublishBoardTypeChipLabel("image")).toBe("Image");
    expect(workspacePublishBoardTypeChipLabel("lora")).toBe("LoRA");
  });
});

describe("workspacePublishBoardCountsLabel", () => {
  it("summarizes all three canonical overview buckets", () => {
    expect(workspacePublishBoardCountsLabel(row())).toBe(
      "7 project publishes · 2.0 KB in project · 9 total publishes",
    );
  });

  it("zero-fills a missing row and handles singular/plural forms", () => {
    expect(workspacePublishBoardCountsLabel(undefined)).toBe(
      "0 project publishes · — in project · 0 total publishes",
    );
    expect(
      workspacePublishBoardCountsLabel(
        row({
          counts: counts({
            project_published: 1,
            project_bytes: 0,
            total_published: 1,
          }),
        }),
      ),
    ).toBe("1 project publish · 0 B in project · 1 total publish");
  });
});

describe("workspacePublishBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspacePublishBoardRows(
      board({
        publishes: [
          row(),
          row({
            asset_id: "a-2",
            asset_name: "clip.mov",
            asset_type: "video",
            project_name: "  ",
            version: 1,
            size_bytes: 0,
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["a-1", "a-2"]);
    expect(rows[0]).toMatchObject({
      assetId: "a-1",
      assetName: "hero.png",
      assetType: "image",
      typeLabel: "Image",
      typeTone: "info",
      projectId: "p1",
      projectName: "A Short Film",
      versionLabel: "v2",
      sizeLabel: "4.0 KB",
      countsLabel: "7 project publishes · 2.0 KB in project · 9 total publishes",
      timestamp: "2026-11-24T10:00:00.000Z",
      relativeTime: formatRelative("2026-11-24T10:00:00.000Z", NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      projectName: "Unknown project",
      typeLabel: "Video",
      versionLabel: "v1",
      sizeLabel: "0 B",
    });
    expect(workspacePublishBoardRows(undefined)).toEqual([]);
  });

  it("uses stable fallbacks for blank names and invalid versions", () => {
    const rows = workspacePublishBoardRows(
      board({ publishes: [row({ asset_name: "  ", version: 0 })] }),
      NOW_MS,
    );
    expect(rows[0]).toMatchObject({ assetName: "Untitled asset", versionLabel: "v?" });
  });
});

describe("workspacePublishBoardTypeBreakdown", () => {
  it("zero-fills every canonical asset type in contract order", () => {
    const chips = workspacePublishBoardTypeBreakdown(board());
    expect(chips.map((chip) => chip.key)).toEqual(ASSET_TYPES);
    expect(chips.find((chip) => chip.key === "image")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "lora")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "image")?.tone).toBe("info");
  });

  it("returns a zero-filled breakdown for a missing board", () => {
    expect(workspacePublishBoardTypeBreakdown(undefined).every((chip) => chip.count === 0)).toBe(
      true,
    );
  });
});

describe("workspacePublishBoardSummary", () => {
  it("summarizes visible rows and the untruncated scope total", () => {
    const rows = workspacePublishBoardRows(board());
    expect(workspacePublishBoardSummary(rows, 9)).toBe(
      "9 published deliverables in scope · latest: hero.png",
    );
  });

  it("handles empty and singular cases", () => {
    expect(workspacePublishBoardSummary([], 0)).toBe("No published deliverables");
    expect(workspacePublishBoardSummary(workspacePublishBoardRows(board()), 1)).toBe(
      "1 published deliverable in scope · latest: hero.png",
    );
  });
});

describe("board availability and copy", () => {
  it("detects populated boards from totals or rows", () => {
    expect(hasWorkspacePublishBoardData(board())).toBe(true);
    expect(hasWorkspacePublishBoardData(board({ total: 3, publishes: [] }))).toBe(true);
    expect(hasWorkspacePublishBoardData(board({ total: 0, publishes: [] }))).toBe(false);
    expect(hasWorkspacePublishBoardData(undefined)).toBe(false);
  });

  it("offers filter- and scope-aware empty copy", () => {
    expect(workspacePublishBoardEmptyDescription(false, false)).toContain("Publish folder");
    expect(workspacePublishBoardEmptyDescription(false, true)).toContain("this project");
    expect(workspacePublishBoardEmptyDescription(true, false)).toContain("match this type");
  });

  it("formats the generated-at footer defensively", () => {
    expect(workspacePublishBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspacePublishBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspacePublishBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
