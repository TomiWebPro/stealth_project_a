import { describe, expect, it } from "vitest";
import type { TagFeed, TagFeedItem } from "../../lib/types";
import {
  buildTagFeedOptions,
  tagFeedCountLabel,
  tagFeedEmptyDescription,
  tagFeedGeneratedAtLabel,
  tagFeedRows,
  tagFeedSummary,
  tagFeedTagLabel,
  TAG_FEED_LIMITS,
} from "./tagFeedHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

const tags: TagFeedItem[] = [
  {
    tag: "character",
    asset_count: 6,
    project_count: 2,
    newest_asset_at: "2026-01-01T00:50:00Z",
  },
  {
    tag: "env",
    asset_count: 1,
    project_count: 1,
    newest_asset_at: "2026-01-01T00:40:00Z",
  },
  {
    tag: "orphan",
    asset_count: 0,
    project_count: 0,
    newest_asset_at: "",
  },
];

const feed: TagFeed = {
  items: tags,
  total: 9,
  generated_at: "2026-01-01T00:59:30Z",
};

describe("buildTagFeedOptions", () => {
  it("omits the project scope when unscoped and includes it otherwise", () => {
    expect(buildTagFeedOptions(undefined, 25)).toEqual({ limit: 25 });
    expect(buildTagFeedOptions("11111111-1111-4111-8111-111111111111", 10)).toEqual({
      projectId: "11111111-1111-4111-8111-111111111111",
      limit: 10,
    });
  });
});

describe("page-size constants", () => {
  it("offers three page sizes", () => {
    expect(TAG_FEED_LIMITS).toEqual([10, 25, 50]);
  });
});

describe("tagFeedTagLabel", () => {
  it("prefixes tags with a hash and falls back for empty values", () => {
    expect(tagFeedTagLabel("env")).toBe("#env");
    expect(tagFeedTagLabel("")).toBe("—");
    expect(tagFeedTagLabel(null)).toBe("—");
    expect(tagFeedTagLabel(undefined)).toBe("—");
  });
});

describe("tagFeedCountLabel", () => {
  it("pluralizes only for non-single counts", () => {
    expect(tagFeedCountLabel(0, "asset")).toBe("0 assets");
    expect(tagFeedCountLabel(1, "asset")).toBe("1 asset");
    expect(tagFeedCountLabel(2, "project")).toBe("2 projects");
  });

  it("treats non-finite counts as zero", () => {
    expect(tagFeedCountLabel(Number.NaN, "asset")).toBe("0 assets");
  });
});

describe("tagFeedRows", () => {
  it("maps canonical tags to render-ready rows in wire order", () => {
    const rows = tagFeedRows(feed, NOW);
    expect(rows.map((row) => row.key)).toEqual(["character", "env", "orphan"]);
    expect(rows[0]).toMatchObject({
      tag: "character",
      tagLabel: "#character",
      assetCount: 6,
      projectCount: 2,
      newestAssetAt: "2026-01-01T00:50:00Z",
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      tagLabel: "#env",
      assetCount: 1,
      projectCount: 1,
      relativeTime: "20 minutes ago",
    });
    expect(rows[2]).toMatchObject({
      tagLabel: "#orphan",
      assetCount: 0,
      projectCount: 0,
      relativeTime: "—",
    });
  });

  it("returns no rows for an absent, empty or item-less feed", () => {
    expect(tagFeedRows(undefined, NOW)).toEqual([]);
    expect(tagFeedRows({ items: [], total: 0, generated_at: "" }, NOW)).toEqual([]);
    expect(tagFeedRows({ total: 0, generated_at: "" }, NOW)).toEqual([]);
  });

  it("skips malformed items and zero-fills missing counts", () => {
    const rows = tagFeedRows(
      {
        items: [
          { tag: "", asset_count: 3, project_count: 1, newest_asset_at: "x" },
          { tag: "partial", asset_count: Number.NaN, project_count: 0, newest_asset_at: "bad-date" },
        ] as TagFeedItem[],
        total: 2,
        generated_at: "",
      },
      NOW,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ tag: "partial", assetCount: 0, relativeTime: "bad-date" });
  });
});

describe("tagFeedSummary", () => {
  it("derives a summary from rows and the untruncated total", () => {
    expect(tagFeedSummary(tagFeedRows(feed, NOW), feed.total)).toBe(
      "9 distinct tags · latest: #character",
    );
    expect(tagFeedSummary(tagFeedRows(feed, NOW).slice(0, 1))).toBe(
      "1 distinct tag · latest: #character",
    );
  });

  it("reports no tags for an empty feed", () => {
    expect(tagFeedSummary([])).toBe("No tags");
    expect(tagFeedSummary([], 9)).toBe("No tags");
  });
});

describe("tagFeedGeneratedAtLabel", () => {
  it("formats the generated-at timestamp or returns an empty label", () => {
    expect(tagFeedGeneratedAtLabel(feed, NOW)).toBe("30 seconds ago");
    expect(tagFeedGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(tagFeedGeneratedAtLabel({ total: 0, generated_at: "" }, NOW)).toBe("");
  });
});

describe("tagFeedEmptyDescription", () => {
  it("returns scope-aware copy", () => {
    expect(tagFeedEmptyDescription(true)).toContain("in this project");
    expect(tagFeedEmptyDescription(false)).not.toContain("in this project");
  });
});
