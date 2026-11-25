import { describe, expect, it } from "vitest";
import type {
  Project,
  TagOverviewCounts,
  WorkspaceTagBoard,
  WorkspaceTagRow,
} from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildWorkspaceTagBoardOptions,
  hasWorkspaceTagBoardData,
  WORKSPACE_TAG_BOARD_LIMITS,
  workspaceTagBoardCountsLabel,
  workspaceTagBoardEmptyDescription,
  workspaceTagBoardGeneratedAtLabel,
  workspaceTagBoardProjectBreakdown,
  workspaceTagBoardRows,
  workspaceTagBoardScopeChips,
  workspaceTagBoardSummary,
  workspaceTagBoardTagLabel,
} from "./workspaceTagBoardHelpers";

const NOW = "2026-11-23T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);

function counts(overrides: Partial<TagOverviewCounts> = {}): TagOverviewCounts {
  return { tagged_assets: 4, tagged_projects: 2, scope_assets: 10, ...overrides };
}

function row(overrides: Partial<WorkspaceTagRow> = {}): WorkspaceTagRow {
  return {
    tag: "hero",
    asset_count: 4,
    project_count: 2,
    newest_asset_at: "2026-11-20T12:00:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceTagBoard> = {}): WorkspaceTagBoard {
  return {
    tags: [row()],
    total: 1,
    by_project: [
      { project_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", tags: 3, tagged_assets: 5, assignments: 9 },
      { project_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", tags: 2, tagged_assets: 4, assignments: 6 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

function project(id: string, name: string): Project {
  return { id, name } as Project;
}

describe("buildWorkspaceTagBoardOptions", () => {
  it("uses the unfiltered defaults", () => {
    expect(buildWorkspaceTagBoardOptions(undefined)).toEqual({ limit: 20 });
  });

  it("passes a trimmed project scope and page size through to the hook", () => {
    expect(buildWorkspaceTagBoardOptions("  p1  ", 50)).toEqual({ projectId: "p1", limit: 50 });
  });

  it("omits a blank project scope", () => {
    expect(buildWorkspaceTagBoardOptions("   ", 10)).toEqual({ limit: 10 });
  });

  it("offers only endpoint-valid page sizes", () => {
    expect(WORKSPACE_TAG_BOARD_LIMITS.every((limit) => limit >= 1 && limit <= 100)).toBe(true);
  });
});

describe("workspaceTagBoardTagLabel", () => {
  it("prefixes a tag with a hash", () => {
    expect(workspaceTagBoardTagLabel("hero")).toBe("#hero");
    expect(workspaceTagBoardTagLabel("  hero  ")).toBe("#hero");
  });

  it("falls back safely for a missing or blank tag", () => {
    expect(workspaceTagBoardTagLabel(null)).toBe("#—");
    expect(workspaceTagBoardTagLabel("   ")).toBe("#—");
  });
});

describe("workspaceTagBoardCountsLabel", () => {
  it("renders the canonical overview counters", () => {
    expect(workspaceTagBoardCountsLabel(counts())).toBe(
      "4 tagged assets · 2 projects · 10 assets in scope",
    );
  });

  it("zero-fills missing or malformed counters", () => {
    expect(workspaceTagBoardCountsLabel()).toBe("0 tagged assets · 0 projects · 0 assets in scope");
    expect(workspaceTagBoardCountsLabel({ tagged_assets: -1, tagged_projects: 1.5, scope_assets: 0 })).toBe(
      "0 tagged assets · 0 projects · 0 assets in scope",
    );
  });

  it("uses the singular form for a count of one", () => {
    expect(workspaceTagBoardCountsLabel(counts({ tagged_assets: 1, tagged_projects: 1, scope_assets: 1 }))).toBe(
      "1 tagged asset · 1 project · 1 asset in scope",
    );
  });
});

describe("workspaceTagBoardRows", () => {
  it("maps the canonical board page into render-ready rows preserving order", () => {
    const rows = workspaceTagBoardRows(board(), NOW_MS);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      key: "hero",
      tag: "hero",
      tagLabel: "#hero",
      tone: "info",
      assetCountLabel: "4 assets",
      projectCountLabel: "2 projects",
      countsLabel: "4 tagged assets · 2 projects · 10 assets in scope",
      timestamp: "2026-11-20T12:00:00.000Z",
      relativeTime: formatRelative("2026-11-20T12:00:00.000Z", NOW_MS),
    });
  });

  it("skips blank tags and collapses case-insensitive duplicates", () => {
    const rows = workspaceTagBoardRows(
      board({
        tags: [row(), row({ tag: " HERO " }), row({ tag: "   " })],
      }),
      NOW_MS,
    );
    expect(rows.map((r) => r.key)).toEqual(["hero"]);
  });

  it("render-safely handles missing rows and timestamps", () => {
    const rows = workspaceTagBoardRows(
      board({
        tags: [row({ tag: "x", newest_asset_at: "" })],
      }),
      NOW_MS,
    );
    expect(rows[0]?.timestamp).toBe("");
  });

  it("returns no rows for an absent board", () => {
    expect(workspaceTagBoardRows(undefined, NOW_MS)).toEqual([]);
  });
});

describe("workspaceTagBoardProjectBreakdown", () => {
  it("sorts by descending assignments then project id with friendly labels", () => {
    const chips = workspaceTagBoardProjectBreakdown(board());
    expect(chips.map((c) => c.count)).toEqual([9, 6]);
    expect(chips[0]).toMatchObject({ label: "aaaaaaaa…", tone: "neutral" });
  });

  it("breaks ties deterministically by project id", () => {
    const chips = workspaceTagBoardProjectBreakdown(
      board({
        by_project: [
          { project_id: "zzz", tags: 1, tagged_assets: 1, assignments: 2 },
          { project_id: "aaa", tags: 1, tagged_assets: 1, assignments: 2 },
        ],
      }),
    );
    expect(chips.map((c) => c.key)).toEqual(["aaa", "zzz"]);
  });

  it("zero-fills and ignores malformed entries", () => {
    expect(workspaceTagBoardProjectBreakdown(board({ by_project: undefined }))).toEqual([]);
    const chips = workspaceTagBoardProjectBreakdown(
      board({
        by_project: [{ project_id: "p", tags: 1, tagged_assets: 1, assignments: Number.NaN }],
      }),
    );
    expect(chips).toEqual([]);
  });
});

describe("workspaceTagBoardScopeChips", () => {
  it("starts with an All projects chip", () => {
    expect(workspaceTagBoardScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });

  it("deduplicates projects by id and falls back to the id for a blank name", () => {
    const chips = workspaceTagBoardScopeChips([
      project("p1", "A Short Film"),
      project("p1", "Duplicate"),
      project("p2", "   "),
    ]);
    expect(chips.map((c) => c.label)).toEqual(["All projects", "A Short Film", "p2"]);
    expect(chips.map((c) => c.projectId)).toEqual([undefined, "p1", "p2"]);
  });
});

describe("summary, emptiness and footer helpers", () => {
  it("summarizes the visible rows and the untruncated scope total", () => {
    expect(workspaceTagBoardSummary(workspaceTagBoardRows(board(), NOW_MS), 7)).toBe(
      "7 tags in scope · newest: #hero",
    );
    expect(workspaceTagBoardSummary([], 0)).toBe("No tags");
  });

  it("detects populated and empty boards", () => {
    expect(hasWorkspaceTagBoardData(board())).toBe(true);
    expect(hasWorkspaceTagBoardData(board({ tags: [], total: 0 }))).toBe(false);
  });

  it("uses scope-aware empty copy", () => {
    expect(workspaceTagBoardEmptyDescription(false)).toContain("across the workspace");
    expect(workspaceTagBoardEmptyDescription(true)).toContain("in this project");
  });

  it("formats a relative generated-at label and tolerates a missing one", () => {
    expect(workspaceTagBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceTagBoardGeneratedAtLabel(board({ generated_at: "bad" }), NOW_MS)).toBe("bad");
    expect(workspaceTagBoardGeneratedAtLabel(undefined)).toBe("");
  });
});
