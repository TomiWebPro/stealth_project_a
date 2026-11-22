import { describe, expect, it } from "vitest";
import type { VersionDomainOverview, VersionFeedItem } from "../../lib/types";
import {
  buildVersionDomainOverviewOptions,
  DEFAULT_VERSION_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasVersionDomainOverviewData,
  VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS,
  versionDomainOverviewAsFeed,
  versionDomainOverviewAsStats,
  versionDomainOverviewEmptyDescription,
  versionDomainOverviewGeneratedAtLabel,
  versionDomainOverviewLimitChipLabel,
  versionDomainOverviewProjectRows,
  versionDomainOverviewRecentRows,
  versionDomainOverviewStatRows,
  versionDomainOverviewSummary,
  versionDomainOverviewVersionRows,
} from "./versionDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const PROJECT = "11111111-1111-4111-8111-111111111111";
const OTHER_PROJECT = "cccccccc-3333-4333-8333-333333333333";
const A1 = "aaaaaaaa-1111-4111-8111-111111111111";
const A2 = "bbbbbbbb-2222-4222-8222-222222222222";

function version(id: string, overrides: Partial<VersionFeedItem> = {}): VersionFeedItem {
  return {
    asset_id: id,
    project_id: PROJECT,
    project_name: "Studio Org",
    asset_name: "Shot 01 final",
    asset_type: "video",
    version: 2,
    created_by: "user-1",
    created_at: "2026-01-01T00:45:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<VersionDomainOverview> = {}): VersionDomainOverview {
  return {
    counts: { total_versions: 9, total_assets: 3, revisions: 2 },
    by_version: [
      { version: 1, count: 5 },
      { version: 2, count: 3 },
      { version: 3, count: 1 },
    ],
    by_project: [
      { project_id: PROJECT, versions: 6, assets: 2 },
      { project_id: OTHER_PROJECT, versions: 3, assets: 1 },
    ],
    recent_versions: [
      version(A1),
      version(A2, {
        asset_name: "Char turnaround",
        asset_type: "image",
        version: 1,
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_version_at: "2026-01-01T00:45:00Z",
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

const emptyOverview: VersionDomainOverview = {
  counts: { total_versions: 0, total_assets: 0, revisions: 0 },
  by_version: [],
  by_project: [],
  recent_versions: [],
  newest_version_at: null,
  generated_at: "2026-01-01T00:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildVersionDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildVersionDomainOverviewOptions(PROJECT, 25)).toEqual({
      projectId: PROJECT,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_VERSION_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(VERSION_DOMAIN_OVERVIEW_RECENT_LIMITS.map(versionDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the VersionStats view model", () => {
    const stats = versionDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total_versions: 9,
      total_assets: 3,
      revisions: 2,
      newest_version_at: "2026-01-01T00:45:00Z",
      generated_at: "2026-01-01T00:59:30Z",
    });
    expect(stats.by_version).toHaveLength(3);
    expect(stats.by_project).toHaveLength(2);
  });

  it("zero-fills every VersionStats field for a missing snapshot", () => {
    expect(versionDomainOverviewAsStats(undefined)).toEqual({
      total_versions: 0,
      total_assets: 0,
      revisions: 0,
      by_version: [],
      by_project: [],
      newest_version_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total_versions: -4, total_assets: Number.NaN, revisions: -2 },
    });
    const stats = versionDomainOverviewAsStats(bad);
    expect(stats.total_versions).toBe(0);
    expect(stats.total_assets).toBe(0);
    expect(stats.revisions).toBe(0);
  });

  it("maps the bounded recent page onto the VersionFeed view model with a whole-scope total", () => {
    const feed = versionDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(9);
    expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.asset_id).toBe(A1);
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(versionDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the four canonical version cards plus the bounded recent count", () => {
    const rows = versionDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual([
      "versions",
      "assets",
      "revisions",
      "newest",
      "recent",
    ]);
    expect(rows[0]).toMatchObject({ label: "Total versions", value: "9" });
    expect(rows[1]).toMatchObject({ label: "Versioned assets", value: "3" });
    expect(rows[2]).toMatchObject({ label: "Revisions", value: "2" });
    expect(rows[3]).toMatchObject({ label: "Newest version", value: "15 minutes ago" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = versionDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "—", "0"]);
  });

  it("reuses the canonical zero-filled version distribution in ascending order", () => {
    const rows = versionDomainOverviewVersionRows(overview());
    expect(rows.map((row) => row.label)).toEqual(["v1", "v2", "v3"]);
    expect(rows[0]).toMatchObject({ count: 5, percent: 56, fraction: 5 / 9 });
    expect(rows.every((row) => row.fraction >= 0 && row.fraction <= 1)).toBe(true);
  });

  it("reuses the canonical descending per-project distribution with asset details", () => {
    const rows = versionDomainOverviewProjectRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ count: 6, detail: "2 assets" });
    expect(rows[1]).toMatchObject({ count: 3, detail: "1 assets" });
  });

  it("returns zero breakdown rows for a missing snapshot", () => {
    expect(versionDomainOverviewVersionRows(undefined)).toEqual([]);
    expect(versionDomainOverviewProjectRows(null)).toEqual([]);
  });
});

describe("recent version rows", () => {
  it("maps recent versions to render-ready rows in wire order", () => {
    const rows = versionDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      assetId: A1,
      assetName: "Shot 01 final",
      projectName: "Studio Org",
      versionLabel: "v2",
      relativeTime: "15 minutes ago",
    });
    expect(rows[1]).toMatchObject({
      assetId: A2,
      assetName: "Char turnaround",
      versionLabel: "v1",
      relativeTime: "30 minutes ago",
    });
  });

  it("returns no rows for a missing snapshot", () => {
    expect(versionDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasVersionDomainOverviewData(overview())).toBe(true);
    expect(hasVersionDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasVersionDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a generated-at label", () => {
    expect(versionDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
    expect(versionDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(versionDomainOverviewSummary(overview())).toBe("9 versions · 3 assets · 2 revisions");
    expect(versionDomainOverviewSummary(emptyOverview)).toBe("0 versions · 0 assets · 0 revisions");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(versionDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(versionDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});
