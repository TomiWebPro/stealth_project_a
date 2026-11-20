import { describe, expect, it } from "vitest";
import type { SearchFeed, SearchOverview } from "../../lib/types";
import {
  buildSearchOverviewOptions,
  buildSearchPickerOptions,
  hasSearchOverviewData,
  searchOverviewActiveOption,
  searchOverviewEmptyDescription,
  searchOverviewGeneratedAtLabel,
  searchOverviewIdentity,
  searchOverviewKindLabel,
  searchOverviewKindRows,
  searchOverviewKindTone,
  searchOverviewNavigation,
  searchOverviewPickerOptions,
  searchOverviewProjectDocuments,
  searchOverviewRecentDocuments,
  searchOverviewRelativeLabel,
  searchOverviewSelectedRow,
  searchOverviewStatRows,
  searchOverviewSummaryLabel,
  searchOverviewWorkspaceDocuments,
  SEARCH_OVERVIEW_LIMITS,
  SEARCH_OVERVIEW_PICKER_LIMIT,
} from "./searchOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const overview: SearchOverview = {
  kind: "asset",
  id: "asset-1",
  title: "Hero character",
  subtitle: "  char design  ",
  project_id: "p-1",
  project_name: " Prototype ",
  updated_at: "2026-01-01T00:50:00Z",
  counts: {
    project_documents: 9,
    workspace_documents: 27,
    by_kind: [
      { kind: "asset", count: 6 },
      { kind: "project", count: 2 },
      { kind: "conversation", count: 1 },
    ],
  },
  recent_documents: [
    {
      kind: "asset",
      id: "asset-1",
      title: "Hero character",
      subtitle: "char design",
      project_id: "p-1",
      project_name: "Prototype",
      updated_at: "2026-01-01T00:50:00Z",
    },
    {
      kind: "conversation",
      id: "conv-1",
      title: "Shot planning",
      subtitle: null,
      project_id: "p-1",
      project_name: "Prototype",
      updated_at: "2026-01-01T00:40:00Z",
    },
  ],
  generated_at: "2026-01-01T00:59:30Z",
};

const emptyOverview: SearchOverview = {
  ...overview,
  counts: { project_documents: 0, workspace_documents: 0, by_kind: [] },
  recent_documents: [],
};

const pickerFeed: SearchFeed = {
  items: overview.recent_documents,
  total: 12,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("hook options and constants", () => {
  it("builds bounded overview options and picker options", () => {
    expect(buildSearchOverviewOptions(10)).toEqual({ recentLimit: 10 });
    expect(buildSearchOverviewOptions()).toEqual({ recentLimit: SEARCH_OVERVIEW_LIMITS[0] });
    expect(buildSearchPickerOptions()).toEqual({ limit: SEARCH_OVERVIEW_PICKER_LIMIT });
    expect(buildSearchPickerOptions("p-1")).toEqual({
      limit: SEARCH_OVERVIEW_PICKER_LIMIT,
      projectId: "p-1",
    });
  });

  it("offers three sibling page sizes", () => {
    expect(SEARCH_OVERVIEW_LIMITS).toEqual([10, 25, 50]);
    expect(SEARCH_OVERVIEW_PICKER_LIMIT).toBe(50);
  });
});

describe("labels and counts", () => {
  it("formats relative labels and tolerates missing values", () => {
    expect(searchOverviewRelativeLabel("2026-01-01T00:50:00Z", NOW)).toBe("10 minutes ago");
    expect(searchOverviewRelativeLabel(null, NOW)).toBe("");
    expect(searchOverviewGeneratedAtLabel(overview, NOW)).toBe("30 seconds ago");
    expect(searchOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives canonical kind labels and tones", () => {
    expect(searchOverviewKindLabel("project")).toBe("Project");
    expect(searchOverviewKindLabel(undefined)).toBe("Document");
    expect(searchOverviewKindTone("asset")).toBe("accent");
    expect(searchOverviewKindTone("conversation")).toBe("success");
    expect(searchOverviewKindTone(undefined)).toBe("neutral");
  });

  it("zero-fills project/workspace document counts", () => {
    expect(searchOverviewProjectDocuments(overview)).toBe(9);
    expect(searchOverviewWorkspaceDocuments(overview)).toBe(27);
    expect(searchOverviewProjectDocuments(undefined)).toBe(0);
    expect(searchOverviewWorkspaceDocuments(emptyOverview)).toBe(0);
    expect(searchOverviewProjectDocuments({ ...overview, counts: { project_documents: -3, workspace_documents: Number.NaN } })).toBe(0);
  });
});

describe("searchOverviewIdentity", () => {
  it("maps the selected document into render-ready header values", () => {
    expect(searchOverviewIdentity(overview, NOW)).toEqual({
      kindLabel: "Asset",
      kindTone: "accent",
      title: "Hero character",
      subtitle: "char design",
      projectLabel: "Prototype",
      relativeTime: "10 minutes ago",
    });
  });

  it("is render-safe for a missing snapshot", () => {
    expect(searchOverviewIdentity(undefined, NOW)).toMatchObject({
      title: "—",
      subtitle: "—",
      projectLabel: "Unknown project",
      relativeTime: "",
    });
  });
});

describe("searchOverviewStatRows", () => {
  it("derives four headline counters in a stable order", () => {
    const rows = searchOverviewStatRows(overview);
    expect(rows.map((row) => row.key)).toEqual([
      "project-documents",
      "workspace-documents",
      "page",
      "kinds",
    ]);
    expect(rows.map((row) => row.value)).toEqual(["9", "27", "2", "3"]);
  });

  it("zero-fills an absent snapshot", () => {
    expect(searchOverviewStatRows(undefined).map((row) => row.value)).toEqual(["0", "0", "0", "0"]);
  });
});

describe("searchOverviewKindRows", () => {
  it("reuses the zero-filled canonical kind distribution with shares", () => {
    const rows = searchOverviewKindRows(overview);
    expect(rows.map((row) => row.kind)).toEqual(["project", "asset", "conversation"]);
    expect(rows.map((row) => row.count)).toEqual([2, 6, 1]);
    const asset = rows.find((row) => row.kind === "asset")!;
    expect(asset.percent).toBe(67);
    expect(asset.fraction).toBeCloseTo(6 / 9);
    expect(asset.tone).toBe("accent");
  });

  it("returns three zero rows for an absent snapshot", () => {
    const rows = searchOverviewKindRows(undefined);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
  });
});

describe("selected document and siblings", () => {
  it("builds the selected document row and deep-link target via feed helpers", () => {
    expect(searchOverviewSelectedRow(overview, NOW)).toMatchObject({
      key: "asset:asset-1",
      entityId: "asset-1",
      kind: "asset",
      title: "Hero character",
      projectName: "Prototype",
    });
    expect(searchOverviewNavigation(overview, NOW)).toEqual({
      route: "assets",
      params: { assetId: "asset-1" },
      assetsProjectId: "p-1",
    });
    expect(searchOverviewNavigation(undefined, NOW)).toBeUndefined();
  });

  it("maps bounded sibling documents and flags the selected one", () => {
    const rows = searchOverviewRecentDocuments(overview, NOW);
    expect(rows.map((row) => row.key)).toEqual(["asset:asset-1", "conversation:conv-1"]);
    expect(rows.map((row) => row.isCurrent)).toEqual([true, false]);
    expect(rows[1]).toMatchObject({
      kind: "conversation",
      kindLabel: "Conversation",
      title: "Shot planning",
    });
  });

  it("returns no siblings for a missing snapshot", () => {
    expect(searchOverviewRecentDocuments(undefined, NOW)).toEqual([]);
  });
});

describe("state helpers", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasSearchOverviewData(overview)).toBe(true);
    expect(hasSearchOverviewData(emptyOverview)).toBe(false);
    expect(hasSearchOverviewData(undefined)).toBe(false);
  });

  it("derives a one-line summary and scope-aware empty copy", () => {
    expect(searchOverviewSummaryLabel(overview)).toBe("9 project documents · 27 in workspace");
    expect(searchOverviewSummaryLabel(undefined)).toBe("");
    expect(searchOverviewEmptyDescription(false)).toContain("as the studio works");
    expect(searchOverviewEmptyDescription(true)).toContain("in this project");
  });
});

describe("picker", () => {
  it("encodes kind:id values and previews each document", () => {
    const options = searchOverviewPickerOptions(pickerFeed, NOW);
    expect(options.map((option) => option.value)).toEqual(["asset:asset-1", "conversation:conv-1"]);
    expect(options[0]).toMatchObject({ kind: "asset", id: "asset-1" });
    expect(options[0]?.label).toContain("Asset · Hero character");
    expect(searchOverviewPickerOptions(undefined, NOW)).toEqual([]);
  });

  it("resolves the active option and falls back to the first row", () => {
    const options = searchOverviewPickerOptions(pickerFeed, NOW);
    expect(searchOverviewActiveOption(options, "conversation:conv-1")?.id).toBe("conv-1");
    expect(searchOverviewActiveOption(options, "gone")?.id).toBe("asset-1");
    expect(searchOverviewActiveOption([], "gone")).toBeUndefined();
  });
});
