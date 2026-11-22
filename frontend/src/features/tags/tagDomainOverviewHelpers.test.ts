import { describe, expect, it } from "vitest";
import type { TagDomainOverview, TagFeedItem } from "../../lib/types";
import {
  buildTagDomainOverviewOptions,
  DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasTagDomainOverviewData,
  TAG_DOMAIN_OVERVIEW_RECENT_LIMITS,
  tagDomainOverviewAsFeed,
  tagDomainOverviewAsStats,
  tagDomainOverviewEmptyDescription,
  tagDomainOverviewGeneratedAtLabel,
  tagDomainOverviewLimitChipLabel,
  tagDomainOverviewProjectRows,
  tagDomainOverviewRecentRows,
  tagDomainOverviewStatRows,
  tagDomainOverviewSummary,
} from "./tagDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "cccccccc-3333-4333-8333-333333333333";

function recentTag(overrides: Partial<TagFeedItem> = {}): TagFeedItem {
  return {
    tag: "character",
    asset_count: 6,
    project_count: 2,
    newest_asset_at: "2026-01-01T00:50:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<TagDomainOverview> = {}): TagDomainOverview {
  return {
    counts: {
      total_tags: 9,
      tagged_assets: 6,
      total_assignments: 12,
      most_used_count: 5,
    },
    by_project: [
      { project_id: PROJECT, tags: 6, tagged_assets: 4, assignments: 7 },
      { project_id: OTHER_PROJECT, tags: 3, tagged_assets: 2, assignments: 5 },
    ],
    recent_tags: [
      recentTag(),
      recentTag({
        tag: "env",
        asset_count: 1,
        project_count: 1,
        newest_asset_at: "2026-01-01T00:40:00Z",
      }),
    ],
    most_used_tag: "character",
    newest_tag_at: "2026-01-01T00:50:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: TagDomainOverview = {
  counts: { total_tags: 0, tagged_assets: 0, total_assignments: 0, most_used_count: 0 },
  by_project: [],
  recent_tags: [],
  most_used_tag: null,
  newest_tag_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildTagDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });
  it("builds project-scoped options", () => {
    expect(buildTagDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });
  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_TAG_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(TAG_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(TAG_DOMAIN_OVERVIEW_RECENT_LIMITS.map(tagDomainOverviewLimitChipLabel)).toEqual(["5", "10", "25"]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts and breakdowns onto the TagStats view model", () => {
    const stats = tagDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_tags: 9,
      tagged_assets: 6,
      total_assignments: 12,
      most_used_count: 5,
      most_used_tag: "character",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_project).toHaveLength(2);
  });
  it("zero-fills every TagStats field for a missing snapshot", () => {
    expect(tagDomainOverviewAsStats(undefined)).toEqual({
      total_tags: 0,
      tagged_assets: 0,
      total_assignments: 0,
      most_used_count: 0,
      most_used_tag: null,
      by_project: [],
      generated_at: "",
    });
  });
  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: {
        total_tags: -4,
        tagged_assets: Number.NaN,
        total_assignments: -2,
        most_used_count: Number.POSITIVE_INFINITY,
      },
    });
    const stats = tagDomainOverviewAsStats(bad);
    expect(stats.total_tags).toBe(0);
    expect(stats.tagged_assets).toBe(0);
    expect(stats.total_assignments).toBe(0);
    expect(stats.most_used_count).toBe(0);
  });
  it("maps the bounded recent page onto the TagFeed view model with a whole-scope total", () => {
    const feed = tagDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(9);
    expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.tag).toBe("character");
  });
  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(tagDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards, breakdowns and recent rows", () => {
  it("renders the four canonical tag cards plus the bounded recent count", () => {
    const rows = tagDomainOverviewStatRows(overview());
    expect(rows.map((row) => row.key)).toEqual(["tags", "assets", "assignments", "most-used", "recent"]);
    expect(rows[0]).toMatchObject({ label: "Distinct tags", value: "9" });
    expect(rows[1]).toMatchObject({ label: "Tagged assets", value: "6" });
    expect(rows[2]).toMatchObject({ label: "Assignments", value: "12" });
    expect(rows[3]).toMatchObject({ label: "Most used tag", value: "#character" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });
  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = tagDomainOverviewStatRows(undefined);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "—", "0"]);
  });
  it("reuses the canonical descending per-project distribution", () => {
    const rows = tagDomainOverviewProjectRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      projectId: PROJECT,
      tags: 6,
      taggedAssets: 4,
      assignments: 7,
      percent: 58,
    });
    expect(rows[1]).toMatchObject({ assignments: 5, percent: 42 });
    expect(tagDomainOverviewProjectRows(null)).toEqual([]);
  });
  it("maps recent tags to render-ready rows in wire order", () => {
    const rows = tagDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      tag: "character",
      tagLabel: "#character",
      assetCount: 6,
      projectCount: 2,
      relativeTime: "10 minutes ago",
    });
    expect(rows[1]).toMatchObject({ tagLabel: "#env", relativeTime: "20 minutes ago" });
    expect(tagDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasTagDomainOverviewData(overview())).toBe(true);
    expect(hasTagDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasTagDomainOverviewData(undefined)).toBe(false);
  });
  it("derives a generated-at label", () => {
    expect(tagDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30s ago");
    expect(tagDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });
  it("derives a one-line whole-scope summary", () => {
    expect(tagDomainOverviewSummary(overview())).toBe("9 tags · 6 tagged assets · 12 assignments");
    expect(tagDomainOverviewSummary(emptyOverview)).toBe("0 tags · 0 tagged assets · 0 assignments");
  });
  it("provides scope-aware empty-state copy", () => {
    expect(tagDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(tagDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});
