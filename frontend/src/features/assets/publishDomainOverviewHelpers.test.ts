import { describe, expect, it } from "vitest";
import type { PublishDomainOverview, PublishFeedItem } from "../../lib/types";
import {
  buildPublishDomainOverviewOptions,
  DEFAULT_PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasPublishDomainOverviewData,
  PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS,
  publishDomainOverviewAsFeed,
  publishDomainOverviewAsStats,
  publishDomainOverviewEmptyDescription,
  publishDomainOverviewGeneratedAtLabel,
  publishDomainOverviewLimitChipLabel,
  publishDomainOverviewProjectRows,
  publishDomainOverviewRecentRows,
  publishDomainOverviewStatRows,
  publishDomainOverviewSummary,
  publishDomainOverviewVersionRows,
} from "./publishDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const A1 = "aaaaaaaa-1111-4111-8111-111111111111";
const A2 = "bbbbbbbb-2222-4222-8222-222222222222";

function published(id: string, overrides: Partial<PublishFeedItem> = {}): PublishFeedItem {
  return {
    asset_id: id,
    asset_name: "Shot 01 final",
    asset_type: "video",
    project_id: PROJECT,
    project_name: "Studio Org",
    version: 2,
    size_bytes: 1024 * 1024,
    published_at: "2026-01-01T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<PublishDomainOverview> = {}): PublishDomainOverview {
  return {
    counts: { total_published: 9, total_bytes: 4 * 1024 * 1024 + 512 * 1024 },
    by_version: [
      { version: 1, count: 4 },
      { version: 2, count: 3 },
      { version: 3, count: 2 },
    ],
    by_project: [
      { project_id: PROJECT, published: 6, bytes: 4 * 1024 * 1024 },
      { project_id: "proj-cccc-3333", published: 1, bytes: 512 * 1024 },
    ],
    recent_publishes: [
      published(A1),
      published(A2, {
        asset_name: "Char turnaround",
        asset_type: "image",
        project_name: "Other Project",
        version: 1,
        size_bytes: 2048,
        published_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_published_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: PublishDomainOverview = {
  counts: { total_published: 0, total_bytes: 0 },
  by_version: [],
  by_project: [],
  recent_publishes: [],
  newest_published_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildPublishDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildPublishDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(PUBLISH_DOMAIN_OVERVIEW_RECENT_LIMITS.map(publishDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the PublishStats view model", () => {
    const stats = publishDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_published: 9,
      total_bytes: 4 * 1024 * 1024 + 512 * 1024,
      newest_published_at: "2026-01-01T00:45:00Z",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_version).toHaveLength(3);
    expect(stats.by_project).toHaveLength(2);
  });

  it("zero-fills every PublishStats field for a missing snapshot", () => {
    expect(publishDomainOverviewAsStats(undefined)).toEqual({
      total_published: 0,
      total_bytes: 0,
      by_version: [],
      by_project: [],
      newest_published_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total_published: -4, total_bytes: Number.NaN },
    });
    const stats = publishDomainOverviewAsStats(bad);
    expect(stats.total_published).toBe(0);
    expect(stats.total_bytes).toBe(0);
  });

  it("maps the bounded recent page onto the PublishFeed view model with a whole-scope total", () => {
    const feed = publishDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(9);
    expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.asset_id).toBe(A1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(publishDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the four canonical publish cards plus the bounded recent count", () => {
    const rows = publishDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "published",
      "delivered",
      "versions",
      "newest",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Published", value: "9" });
    expect(rows[1]).toMatchObject({ label: "Delivered", value: "4.5 MB" });
    expect(rows[2]).toMatchObject({ label: "Versions", value: "3" });
    expect(rows[3]).toMatchObject({ label: "Newest publish", value: "15 minutes ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = publishDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0 B", "0", "—", "0"]);
  });

  it("reuses the canonical zero-filled version distribution in ascending order", () => {
    const rows = publishDomainOverviewVersionRows(overview());
    expect(rows.map((row) => row.label)).toEqual(["v1", "v2", "v3"]);
    expect(rows[0]).toMatchObject({ count: 4, percent: 44, fraction: 4 / 9 });
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
  });

  it("reuses the canonical descending per-project distribution with byte details", () => {
    const rows = publishDomainOverviewProjectRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ count: 6, detail: "4.0 MB" });
    expect(rows[1]).toMatchObject({ count: 1, detail: "512.0 KB" });
  });

  it("returns zero breakdown rows for a missing snapshot", () => {
    expect(publishDomainOverviewVersionRows(undefined)).toEqual([]);
    expect(publishDomainOverviewProjectRows(null)).toEqual([]);
  });
});

describe("recent publication rows", () => {
  it("maps recent publications to render-ready rows in wire order", () => {
    const rows = publishDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      assetId: A1,
      assetName: "Shot 01 final",
      projectName: "Studio Org",
      versionLabel: "v2",
      sizeLabel: "1.0 MB",
      relativeTime: "15 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      assetId: A2,
      assetName: "Char turnaround",
      versionLabel: "v1",
      sizeLabel: "2.0 KB",
      relativeTime: "30 minutes ago",
    });
  });

  it("returns no rows for a missing snapshot", () => {
    expect(publishDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasPublishDomainOverviewData(overview())).toBe(true);
    expect(hasPublishDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasPublishDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(publishDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
    expect(publishDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(publishDomainOverviewSummary(overview())).toBe("9 published · 4.5 MB delivered");
    expect(publishDomainOverviewSummary(emptyOverview)).toBe("0 published · 0 B delivered");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(publishDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(publishDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});
