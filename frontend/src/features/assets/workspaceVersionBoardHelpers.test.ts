import { describe, expect, it } from "vitest";
import type {
  VersionOverviewCounts,
  WorkspaceVersionBoard,
  WorkspaceVersionRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceVersionBoardOptions,
  hasWorkspaceVersionBoardData,
  WORKSPACE_VERSION_BOARD_LIMITS,
  workspaceVersionBoardCountsLabel,
  workspaceVersionBoardEmptyDescription,
  workspaceVersionBoardGeneratedAtLabel,
  workspaceVersionBoardRows,
  workspaceVersionBoardSummary,
  workspaceVersionBoardVersionBreakdown,
} from "./workspaceVersionBoardHelpers";

const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const CREATED = "2026-11-24T10:00:00.000Z";

function counts(overrides: Partial<VersionOverviewCounts> = {}): VersionOverviewCounts {
  return { asset_versions: 7, revisions: 3, ...overrides };
}

function row(overrides: Partial<WorkspaceVersionRow> = {}): WorkspaceVersionRow {
  return {
    asset_id: "asset-1",
    project_id: "project-1",
    project_name: "A Short Film",
    asset_name: "hero.png",
    asset_type: "image",
    version: 2,
    created_by: "creator-123456",
    created_at: CREATED,
    is_latest: true,
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceVersionBoard> = {}): WorkspaceVersionBoard {
  return {
    versions: [row()],
    total: 1,
    by_version: [{ version: 1, count: 4 }, { version: 2, count: 3 }],
    generated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceVersionBoardOptions", () => {
  it("uses the unfiltered default limit", () => {
    expect(buildWorkspaceVersionBoardOptions()).toEqual({ limit: 20 });
  });

  it("passes project scope and page size through to the hook", () => {
    expect(buildWorkspaceVersionBoardOptions("project-1", 50)).toEqual({
      projectId: "project-1",
      limit: 50,
    });
  });

  it("omits an empty project scope and offers only endpoint-valid page sizes", () => {
    expect(buildWorkspaceVersionBoardOptions(undefined, 10)).toEqual({ limit: 10 });
    expect(WORKSPACE_VERSION_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("workspaceVersionBoardCountsLabel", () => {
  it("summarizes both canonical whole-asset overview buckets", () => {
    expect(workspaceVersionBoardCountsLabel(row())).toBe("7 versions · 3 revisions");
  });

  it("zero-fills a missing row and handles singular forms", () => {
    expect(workspaceVersionBoardCountsLabel(undefined)).toBe("0 versions · 0 revisions");
    expect(
      workspaceVersionBoardCountsLabel(row({ counts: counts({ asset_versions: 1, revisions: 1 }) })),
    ).toBe("1 version · 1 revision");
  });
});

describe("workspaceVersionBoardRows", () => {
  it("maps canonical rows into render-ready models preserving wire order", () => {
    const rows = workspaceVersionBoardRows(
      board({
        versions: [
          row(),
          row({
            asset_id: "asset-2",
            asset_name: "  ",
            asset_type: "lora",
            project_name: "  ",
            version: 0,
            created_by: "",
            is_latest: false,
            created_at: "2026-11-23T10:00:00.000Z",
            counts: counts({ asset_versions: 2, revisions: 0 }),
          }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.id)).toEqual(["asset-1:2", "asset-2:0"]);
    expect(rows[0]).toMatchObject({
      assetName: "hero.png",
      typeLabel: "Image",
      projectName: "A Short Film",
      versionLabel: "v2",
      latestLabel: "Latest",
      latestTone: "success",
      countsLabel: "7 versions · 3 revisions",
      relativeTime: formatRelative(CREATED, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      assetName: "Untitled asset",
      typeLabel: "LoRA",
      projectName: "Unknown project",
      versionLabel: "—",
      latestLabel: "Earlier",
      latestTone: "neutral",
      creatorLabel: "—",
      countsLabel: "2 versions · 0 revisions",
    });
  });

  it("returns no rows for missing or empty boards", () => {
    expect(workspaceVersionBoardRows(undefined, NOW_MS)).toEqual([]);
    expect(workspaceVersionBoardRows(board({ versions: [] }), NOW_MS)).toEqual([]);
  });

  it("abbreviates opaque creator ids", () => {
    const [result] = workspaceVersionBoardRows(board(), NOW_MS);
    expect(result?.creatorLabel).toBe("creator-…");
  });
});

describe("workspaceVersionBoardVersionBreakdown", () => {
  it("sorts canonical buckets ascending by version number", () => {
    expect(
      workspaceVersionBoardVersionBreakdown(
        board({ by_version: [{ version: 3, count: 1 }, { version: 1, count: 5 }] }),
      ),
    ).toEqual([
      { key: 1, label: "v1", count: 5 },
      { key: 3, label: "v3", count: 1 },
    ]);
  });

  it("drops malformed buckets and zero-fills missing breakdowns", () => {
    expect(
      workspaceVersionBoardVersionBreakdown(
        board({ by_version: [{ version: 1, count: -4 }, { version: 2, count: 0 }] }),
      ),
    ).toEqual([{ key: 1, label: "v1", count: 0 }, { key: 2, label: "v2", count: 0 }]);
    expect(workspaceVersionBoardVersionBreakdown(undefined)).toEqual([]);
    expect(workspaceVersionBoardVersionBreakdown(board({ by_version: undefined }))).toEqual([]);
  });
});

describe("workspaceVersionBoardSummary", () => {
  it("uses the untruncated scope total and the first row's identity", () => {
    const rows = workspaceVersionBoardRows(board({ total: 25 }), NOW_MS);
    expect(workspaceVersionBoardSummary(rows, 25)).toBe("25 versions in scope · latest: hero.png v2");
  });

  it("falls back to the visible rows and reports no data when empty", () => {
    const rows = workspaceVersionBoardRows(board(), NOW_MS);
    expect(workspaceVersionBoardSummary(rows)).toBe("1 version in scope · latest: hero.png v2");
    expect(workspaceVersionBoardSummary([], 0)).toBe("No asset versions");
  });
});

describe("hasWorkspaceVersionBoardData", () => {
  it("trusts the whole-scope total even when the page is empty", () => {
    expect(hasWorkspaceVersionBoardData(board({ total: 3, versions: [] }))).toBe(true);
    expect(hasWorkspaceVersionBoardData(board({ total: 0, versions: [] }))).toBe(false);
    expect(hasWorkspaceVersionBoardData(undefined)).toBe(false);
  });
});

describe("workspaceVersionBoardEmptyDescription", () => {
  it("is scope-aware", () => {
    expect(workspaceVersionBoardEmptyDescription(true)).toContain("this project");
    expect(workspaceVersionBoardEmptyDescription(false)).toContain("assets are registered");
  });
});

describe("workspaceVersionBoardGeneratedAtLabel", () => {
  it("formats a relative label and tolerates a missing timestamp", () => {
    expect(workspaceVersionBoardGeneratedAtLabel(board(), NOW_MS)).toBe(
      formatRelative(NOW, NOW_MS),
    );
    expect(workspaceVersionBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
    expect(workspaceVersionBoardGeneratedAtLabel(undefined, NOW_MS)).toBe("");
  });
});
