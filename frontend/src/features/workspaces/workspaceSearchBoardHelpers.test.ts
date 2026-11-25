import { describe, expect, it } from "vitest";
import { DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT } from "../../lib/workspaceSearch";
import type {
  Project,
  SearchOverviewCounts,
  WorkspaceSearchBoard,
  WorkspaceSearchRow,
} from "../../lib/types";
import {
  buildWorkspaceSearchBoardOptions,
  hasWorkspaceSearchBoardData,
  WORKSPACE_SEARCH_BOARD_KIND_FILTERS,
  WORKSPACE_SEARCH_BOARD_LIMITS,
  workspaceSearchBoardAsStats,
  workspaceSearchBoardCountsLabel,
  workspaceSearchBoardEmptyDescription,
  workspaceSearchBoardGeneratedAtLabel,
  workspaceSearchBoardKindBreakdown,
  workspaceSearchBoardKindLabel,
  workspaceSearchBoardKindTone,
  workspaceSearchBoardNavigation,
  workspaceSearchBoardRows,
  workspaceSearchBoardScopeChips,
  workspaceSearchBoardSummary,
} from "./workspaceSearchBoardHelpers";

const NOW = "2026-11-25T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const ASSET_ID = "22222222-2222-4222-8222-222222222222";

function counts(overrides: Partial<SearchOverviewCounts> = {}): SearchOverviewCounts {
  return { project_documents: 3, workspace_documents: 12, ...overrides };
}

function row(overrides: Partial<WorkspaceSearchRow> = {}): WorkspaceSearchRow {
  return {
    kind: "asset",
    id: ASSET_ID,
    title: "Hero frame",
    subtitle: "Shot 01 first frame",
    project_id: PROJECT_ID,
    project_name: "Aurora",
    updated_at: "2026-11-25T11:55:00.000Z",
    counts: counts(),
    ...overrides,
  };
}

function board(overrides: Partial<WorkspaceSearchBoard> = {}): WorkspaceSearchBoard {
  return {
    documents: [row()],
    total: 9,
    by_kind: [
      { kind: "project", count: 2 },
      { kind: "asset", count: 5 },
      { kind: "conversation", count: 2 },
    ],
    generated_at: NOW,
    ...overrides,
  };
}

function project(overrides: Partial<Project> = {}): Project {
  return {
    id: PROJECT_ID,
    org_id: "33333333-3333-4333-8333-333333333333",
    name: "Aurora",
    created_by: "",
    created_at: NOW,
    updated_at: NOW,
    ...overrides,
  };
}

describe("buildWorkspaceSearchBoardOptions", () => {
  it("uses the transport default page size when unscoped", () => {
    expect(buildWorkspaceSearchBoardOptions(undefined, "all")).toEqual({
      limit: DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT,
    });
  });

  it("passes a trimmed project id, kind and explicit page size through to the hook", () => {
    expect(buildWorkspaceSearchBoardOptions(`  ${PROJECT_ID}  `, "asset", 50)).toEqual({
      projectId: PROJECT_ID,
      kind: "asset",
      limit: 50,
    });
  });

  it("drops a blank project id and the all-kinds sentinel but keeps the page size", () => {
    expect(buildWorkspaceSearchBoardOptions("   ", "all", 10)).toEqual({ limit: 10 });
  });

  it("offers page sizes inside the endpoint's 1..100 bound and the canonical kind filters", () => {
    expect(WORKSPACE_SEARCH_BOARD_LIMITS).toEqual([10, 20, 50]);
    expect(WORKSPACE_SEARCH_BOARD_LIMITS.every((value) => value >= 1 && value <= 100)).toBe(true);
    expect(WORKSPACE_SEARCH_BOARD_KIND_FILTERS.map((filter) => filter.value)).toEqual([
      "all",
      "project",
      "asset",
      "conversation",
    ]);
  });
});

describe("workspaceSearchBoardScopeChips", () => {
  it("always offers an unscoped All chip", () => {
    expect(workspaceSearchBoardScopeChips(undefined)).toEqual([
      { key: "all", label: "All projects", projectId: undefined },
    ]);
  });

  it("deduplicates projects by id and falls back to the id when the name is blank", () => {
    const chips = workspaceSearchBoardScopeChips([
      project(),
      project({ name: "  " }),
      project({ name: "Aurora" }),
    ]);
    expect(chips).toHaveLength(2);
    expect(chips[0]).toMatchObject({ key: "all", projectId: undefined });
    expect(chips[1]).toMatchObject({ key: PROJECT_ID, label: "Aurora", projectId: PROJECT_ID });
  });
});

describe("workspaceSearchBoardCountsLabel", () => {
  it("zero-fills missing counts", () => {
    expect(workspaceSearchBoardCountsLabel(undefined)).toBe(
      "0 project documents · 0 workspace documents",
    );
  });

  it("uses singular forms for a single document and keeps the canonical totals", () => {
    expect(workspaceSearchBoardCountsLabel({ project_documents: 1, workspace_documents: 1 })).toBe(
      "1 project document · 1 workspace document",
    );
    expect(workspaceSearchBoardCountsLabel(counts())).toBe(
      "3 project documents · 12 workspace documents",
    );
  });
});

describe("kind labels and tones", () => {
  it("reuses the canonical search-stats labels", () => {
    expect(workspaceSearchBoardKindLabel("project")).toBe("Project");
    expect(workspaceSearchBoardKindLabel("asset")).toBe("Asset");
    expect(workspaceSearchBoardKindLabel("conversation")).toBe("Conversation");
  });

  it("reuses the canonical kind badge tones", () => {
    expect(workspaceSearchBoardKindTone("project")).toBe("info");
    expect(workspaceSearchBoardKindTone("asset")).toBe("accent");
    expect(workspaceSearchBoardKindTone("conversation")).toBe("success");
  });
});

describe("workspaceSearchBoardRows", () => {
  it("returns no rows for an absent board", () => {
    expect(workspaceSearchBoardRows(undefined, NOW_MS)).toEqual([]);
  });

  it("maps the canonical row fields into render-ready rows preserving wire order", () => {
    const [first] = workspaceSearchBoardRows(board(), NOW_MS);
    expect(first).toMatchObject({
      key: `asset:${ASSET_ID}`,
      entityId: ASSET_ID,
      kind: "asset",
      kindLabel: "Asset",
      kindTone: "accent",
      title: "Hero frame",
      subtitle: "Shot 01 first frame",
      projectId: PROJECT_ID,
      projectName: "Aurora",
      updatedAt: "2026-11-25T11:55:00.000Z",
      relativeTime: "5 minutes ago",
      countsLabel: "3 project documents · 12 workspace documents",
    });
  });

  it("falls back for missing subtitle and project, skipping malformed ids and duplicates", () => {
    const rows = workspaceSearchBoardRows(
      board({
        documents: [
          row({ subtitle: "  ", project_name: null }),
          row(), // duplicate kind:id collapses
          row({ id: "" }), // malformed id skipped
          row({ id: ASSET_ID, kind: "conversation", title: "Chat" }), // distinct key
        ],
      }),
      NOW_MS,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]?.subtitle).toBe("—");
    expect(rows[0]?.projectName).toBe("Unknown project");
    expect(rows[1]?.kind).toBe("conversation");
    expect(rows[1]?.key).toBe(`conversation:${ASSET_ID}`);
  });

  it("preserves newest-first wire order rather than re-sorting", () => {
    const rows = workspaceSearchBoardRows(
      board({
        documents: [
          row({ id: ASSET_ID, title: "Newer" }),
          row({ id: PROJECT_ID, title: "Older" }),
        ],
      }),
      NOW_MS,
    );
    expect(rows.map((item) => item.title)).toEqual(["Newer", "Older"]);
  });
});

describe("workspaceSearchBoardAsStats / workspaceSearchBoardKindBreakdown", () => {
  it("projects the whole-scope total and breakdown onto the canonical stats view", () => {
    const stats = workspaceSearchBoardAsStats(board());
    expect(stats.total_documents).toBe(9);
    expect(stats.by_kind).toHaveLength(3);
    expect(workspaceSearchBoardAsStats(undefined).total_documents).toBe(0);
  });

  it("renders a zero-filled project/asset/conversation breakdown with canonical tones", () => {
    expect(workspaceSearchBoardKindBreakdown(undefined)).toEqual([
      { key: "project", label: "Project", count: 0, tone: "info" },
      { key: "asset", label: "Asset", count: 0, tone: "accent" },
      { key: "conversation", label: "Conversation", count: 0, tone: "success" },
    ]);
    expect(workspaceSearchBoardKindBreakdown(board()).map((chip) => chip.count)).toEqual([2, 5, 2]);
  });
});

describe("workspaceSearchBoardSummary / data detection / copy", () => {
  it("summarises the visible rows and the untruncated scope total", () => {
    expect(workspaceSearchBoardSummary([], 9)).toBe("No documents");
    expect(workspaceSearchBoardSummary(workspaceSearchBoardRows(board(), NOW_MS), 9)).toBe(
      "9 documents in scope · newest: Hero frame",
    );
  });

  it("detects data from the whole-scope total, even when the page is empty", () => {
    expect(hasWorkspaceSearchBoardData(undefined)).toBe(false);
    expect(hasWorkspaceSearchBoardData(board({ documents: [], total: 0 }))).toBe(false);
    expect(hasWorkspaceSearchBoardData(board({ documents: [], total: 4 }))).toBe(true);
  });

  it("gives scope-aware and kind-specific empty-state copy", () => {
    expect(workspaceSearchBoardEmptyDescription(false, "all")).toContain(
      "projects, assets and conversations",
    );
    expect(workspaceSearchBoardEmptyDescription(true, "asset")).toContain(
      "Asset documents in this project",
    );
  });

  it("formats the generated-at footer, returning empty when absent", () => {
    expect(workspaceSearchBoardGeneratedAtLabel(board(), NOW_MS)).toBe("now");
    expect(workspaceSearchBoardGeneratedAtLabel(board({ generated_at: "" }), NOW_MS)).toBe("");
  });
});

describe("workspaceSearchBoardNavigation", () => {
  it("deep-links projects, assets and conversations via the canonical feed rules", () => {
    const rows = workspaceSearchBoardRows(
      board({
        documents: [
          row({ id: PROJECT_ID, kind: "project" }),
          row({ id: ASSET_ID, kind: "asset", project_id: PROJECT_ID }),
          row({ id: ASSET_ID, kind: "conversation", project_id: null }),
        ],
      }),
      NOW_MS,
    );
    expect(workspaceSearchBoardNavigation(rows[0]!)).toEqual({
      route: "projects",
      params: { projectId: PROJECT_ID },
    });
    expect(workspaceSearchBoardNavigation(rows[1]!)).toEqual({
      route: "assets",
      params: { assetId: ASSET_ID },
      assetsProjectId: PROJECT_ID,
    });
    expect(workspaceSearchBoardNavigation(rows[2]!)).toEqual({
      route: "chat",
      params: { conversationId: ASSET_ID },
    });
  });
});
