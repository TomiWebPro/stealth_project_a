import { describe, expect, it } from "vitest";
import type { SearchFeed, SearchFeedItem } from "../../lib/types";
import {
  buildSearchFeedOptions,
  searchFeedEmptyDescription,
  searchFeedGeneratedAtLabel,
  searchFeedNavigation,
  searchFeedRows,
  searchFeedSummary,
  SEARCH_FEED_KIND_FILTERS,
  SEARCH_FEED_LIMITS,
} from "./searchFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const documents: SearchFeedItem[] = [
  {
    kind: "conversation",
    id: "conv-1",
    title: "Shot planning",
    subtitle: null,
    project_id: "p-1",
    project_name: " Prototype ",
    updated_at: "2026-01-01T00:50:00Z",
  },
  {
    kind: "asset",
    id: "asset-1",
    title: "Hero character",
    subtitle: "  char  ",
    project_id: "p-1",
    project_name: "Prototype",
    updated_at: "2026-01-01T00:40:00Z",
  },
  {
    kind: "project",
    id: "proj-1",
    title: "Prototype",
    subtitle: "A test project",
    project_id: "proj-1",
    project_name: "Prototype",
    updated_at: "2026-01-01T00:30:00Z",
  },
  {
    kind: "asset",
    id: "orphan-1",
    title: "Orphan asset",
    subtitle: null,
    project_id: null,
    project_name: null,
    updated_at: "not-a-date",
  },
];

const feed: SearchFeed = {
  items: documents,
  total: 9,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("buildSearchFeedOptions", () => {
  it("omits the kind filter for all and includes scope/page otherwise", () => {
    expect(buildSearchFeedOptions(undefined, "all", 25)).toEqual({ limit: 25 });
    expect(buildSearchFeedOptions("p-1", "all", 10)).toEqual({ projectId: "p-1", limit: 10 });
    expect(buildSearchFeedOptions("p-1", "asset", 50)).toEqual({
      projectId: "p-1",
      kind: "asset",
      limit: 50,
    });
  });
});

describe("filter and page constants", () => {
  it("offers all four kind filters and three page sizes", () => {
    expect(SEARCH_FEED_KIND_FILTERS.map((filter) => filter.value)).toEqual([
      "all",
      "project",
      "asset",
      "conversation",
    ]);
    expect(SEARCH_FEED_LIMITS).toEqual([10, 25, 50]);
  });
});

describe("searchFeedRows", () => {
  it("maps canonical documents to render-ready rows in wire order", () => {
    const rows = searchFeedRows(feed, NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "conversation:conv-1",
      "asset:asset-1",
      "project:proj-1",
      "asset:orphan-1",
    ]);
    expect(rows[0]).toMatchObject({
      entityId: "conv-1",
      kind: "conversation",
      kindLabel: "Conversation",
      kindTone: "success",
      title: "Shot planning",
      subtitle: "—",
      projectName: "Prototype",
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      kind: "asset",
      kindLabel: "Asset",
      kindTone: "accent",
      subtitle: "char",
      projectId: "p-1",
    });
    expect(rows[2]!.kindLabel).toBe("Project");
    expect(rows[3]).toMatchObject({
      projectId: "",
      projectName: "Unknown project",
      relativeTime: "not-a-date",
    });
  });

  it("returns no rows for an absent, empty or item-less feed", () => {
    expect(searchFeedRows(undefined, NOW)).toEqual([]);
    expect(searchFeedRows({ items: [], total: 0, generated_at: "" }, NOW)).toEqual([]);
    expect(searchFeedRows({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });
});

describe("searchFeedSummary", () => {
  it("reports the untruncated total and newest document", () => {
    const rows = searchFeedRows(feed, NOW);
    expect(searchFeedSummary(rows, feed.total)).toBe("9 indexed documents · latest: Shot planning");
  });

  it("uses the visible row count when no total is supplied", () => {
    const rows = searchFeedRows(feed, NOW);
    expect(searchFeedSummary(rows)).toBe("4 indexed documents · latest: Shot planning");
    expect(searchFeedSummary(rows.slice(0, 1))).toBe("1 indexed document · latest: Shot planning");
  });

  it("short-circuits to a no-documents label for an empty feed", () => {
    expect(searchFeedSummary([], 0)).toBe("No documents");
  });
});

describe("searchFeedGeneratedAtLabel", () => {
  it("formats the snapshot timestamp and tolerates missing values", () => {
    expect(searchFeedGeneratedAtLabel(feed, NOW)).toBe("30 seconds ago");
    expect(searchFeedGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(searchFeedGeneratedAtLabel({ total: 0, generated_at: "" }, NOW)).toBe("");
  });
});

describe("searchFeedEmptyDescription", () => {
  it("derives scope- and kind-aware empty copy", () => {
    expect(searchFeedEmptyDescription(false, "all")).toContain("projects, assets and conversations");
    expect(searchFeedEmptyDescription(true, "asset")).toContain("in this project");
    expect(searchFeedEmptyDescription(false, "conversation")).toContain("Conversation documents");
  });
});

describe("searchFeedNavigation", () => {
  const rows = searchFeedRows(feed, NOW);

  it("deep-links projects to the projects route", () => {
    expect(searchFeedNavigation(rows[2]!)).toEqual({
      route: "projects",
      params: { projectId: "proj-1" },
    });
  });

  it("scopes the assets browser before selecting an asset", () => {
    expect(searchFeedNavigation(rows[1]!)).toEqual({
      route: "assets",
      params: { assetId: "asset-1" },
      assetsProjectId: "p-1",
    });
  });

  it("omits the assets scope for a project-less asset", () => {
    expect(searchFeedNavigation(rows[3]!)).toEqual({
      route: "assets",
      params: { assetId: "orphan-1" },
      assetsProjectId: undefined,
    });
  });

  it("deep-links conversations to the chat route", () => {
    expect(searchFeedNavigation(rows[0]!)).toEqual({
      route: "chat",
      params: { conversationId: "conv-1" },
    });
  });
});
