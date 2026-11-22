import { describe, expect, it } from "vitest";
import type { AssetDomainOverview, AssetFeedItem } from "../../lib/types";
import {
  ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS,
  assetDomainOverviewAsFeed,
  assetDomainOverviewAsStats,
  assetDomainOverviewEmptyDescription,
  assetDomainOverviewGeneratedAtLabel,
  assetDomainOverviewLimitChipLabel,
  assetDomainOverviewNewestSignalLabel,
  assetDomainOverviewRecentRows,
  assetDomainOverviewStatusRows,
  assetDomainOverviewStatRows,
  assetDomainOverviewSummary,
  assetDomainOverviewTypeRows,
  buildAssetDomainOverviewOptions,
  DEFAULT_ASSET_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasAssetDomainOverviewData,
} from "./assetDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function asset(id: string, name: string, overrides: Partial<AssetFeedItem> = {}): AssetFeedItem {
  return {
    asset_id: id,
    project_id: P1,
    project_name: "A Short Film",
    type: "image",
    name,
    status: "ready",
    version: 2,
    size_bytes: 4096,
    created_at: "2026-01-01T00:59:00Z",
    updated_at: "2026-01-01T00:59:00Z",
    ...overrides,
  };
}

function overview(overrides: Partial<AssetDomainOverview> = {}): AssetDomainOverview {
  return {
    counts: { total: 8, total_size_bytes: 2048, total_versions: 12 },
    by_type: [
      { type: "image", count: 5 },
      { type: "video", count: 3 },
    ],
    by_status: [
      { status: "ready", count: 7 },
      { status: "failed", count: 1 },
    ],
    recent_assets: [
      asset("11111111-1111-4111-8111-111111111111", "Hero frame"),
      asset("22222222-2222-4222-8222-222222222222", "Splat preview", {
        project_id: P2,
        project_name: "Splat Scene",
        type: "splat",
        status: "processing",
        version: 1,
        size_bytes: 1024 * 1024,
        created_at: "2026-01-01T00:30:00Z",
      }),
    ],
    newest_asset_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: AssetDomainOverview = {
  counts: { total: 0, total_size_bytes: 0, total_versions: 0 },
  by_type: [],
  by_status: [],
  recent_assets: [],
  newest_asset_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildAssetDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildAssetDomainOverviewOptions(P1, 25)).toEqual({ projectId: P1, recentLimit: 25 });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_ASSET_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(ASSET_DOMAIN_OVERVIEW_RECENT_LIMITS.map(assetDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the AssetStats view model", () => {
    expect(assetDomainOverviewAsStats(overview())).toEqual({
      total: 8,
      total_size_bytes: 2048,
      total_versions: 12,
      by_type: [
        { type: "image", count: 5 },
        { type: "video", count: 3 },
      ],
      by_status: [
        { status: "ready", count: 7 },
        { status: "failed", count: 1 },
      ],
      newest_asset_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
  });

  it("zero-fills every AssetStats field for a missing snapshot", () => {
    expect(assetDomainOverviewAsStats(undefined)).toEqual({
      total: 0,
      total_size_bytes: 0,
      total_versions: 0,
      by_type: [],
      by_status: [],
      newest_asset_at: null,
      generated_at: "",
    });
  });

  it("clamps non-finite and negative counts to zero", () => {
    const bad = overview({
      counts: { total: -4, total_size_bytes: Number.NaN, total_versions: Number.POSITIVE_INFINITY },
    });
    const stats = assetDomainOverviewAsStats(bad);
    expect(stats.total).toBe(0);
    expect(stats.total_size_bytes).toBe(0);
    expect(stats.total_versions).toBe(0);
  });

  it("maps the bounded recent page onto the AssetFeed view model with a whole-scope total", () => {
    const feed = assetDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(8);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
    expect(feed.items).toHaveLength(2);
    expect(feed.items?.[0]?.asset_id).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("zero-fills the feed bridge for a missing snapshot", () => {
    expect(assetDomainOverviewAsFeed(null)).toEqual({ items: [], total: 0, generated_at: "" });
  });
});

describe("stat cards and breakdowns", () => {
  it("renders the four canonical inventory cards plus the bounded recent count", () => {
    const rows = assetDomainOverviewStatRows(overview(), NOW);
    expect(rows.map((row) => row.key)).toEqual(["total", "bytes", "versions", "newest", "recent"]);
    expect(rows[0]).toMatchObject({ label: "Total assets", value: "8" });
    expect(rows[1]).toMatchObject({ label: "Stored bytes", value: "2.0 KB" });
    expect(rows[2]).toMatchObject({ label: "Versions", value: "12" });
    expect(rows[4]).toMatchObject({ label: "Recent shown", value: "2" });
  });

  it("zero-fills stat cards when the snapshot is missing", () => {
    const rows = assetDomainOverviewStatRows(undefined, NOW);
    expect(rows.map((row) => row.value)).toEqual(["0", "0 B", "0", "—", "0"]);
  });

  it("reuses the canonical zero-filled type distribution with correct shares", () => {
    const rows = assetDomainOverviewTypeRows(overview());
    expect(rows).toHaveLength(10);
    const image = rows.find((row) => row.type === "image");
    const video = rows.find((row) => row.type === "video");
    expect(image).toMatchObject({ label: "Image", count: 5, percent: 63 });
    expect(video).toMatchObject({ label: "Video", count: 3, percent: 38 });
    expect(rows.filter((row) => row.count === 0)).toHaveLength(8);
  });

  it("reuses the canonical zero-filled status distribution", () => {
    const rows = assetDomainOverviewStatusRows(overview());
    expect(rows).toHaveLength(5);
    expect(rows.find((row) => row.status === "ready")).toMatchObject({
      label: "Ready",
      count: 7,
      tone: "success",
    });
    expect(rows.find((row) => row.status === "failed")).toMatchObject({
      label: "Failed",
      count: 1,
      tone: "danger",
    });
  });

  it("zero-fills type and status breakdowns for a missing snapshot", () => {
    expect(assetDomainOverviewTypeRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(assetDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
  });
});

describe("recent asset rows", () => {
  it("maps recent assets to render-ready rows in wire order", () => {
    const rows = assetDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      assetId: "11111111-1111-4111-8111-111111111111",
      assetName: "Hero frame",
      projectName: "A Short Film",
      typeLabel: "Image",
      statusLabel: "Ready",
      versionLabel: "v2",
      sizeLabel: "4.0 KB",
    });
    expect(rows[0]?.relativeTime).toBe("1 minute ago");
    expect(rows[1]).toMatchObject({
      assetName: "Splat preview",
      projectName: "Splat Scene",
      typeLabel: "Splat",
      versionLabel: "v1",
      sizeLabel: "1.0 MB",
    });
    expect(rows[1]?.relativeTime).toBe("30 minutes ago");
  });

  it("returns no rows for a missing snapshot", () => {
    expect(assetDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("labels, summary and empty detection", () => {
  it("detects populated vs zero-filled snapshots", () => {
    expect(hasAssetDomainOverviewData(overview())).toBe(true);
    expect(hasAssetDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasAssetDomainOverviewData(undefined)).toBe(false);
  });

  it("derives generated-at and newest-asset recency labels", () => {
    expect(assetDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("0s ago");
    expect(assetDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    expect(assetDomainOverviewNewestSignalLabel(overview(), NOW)).toBe("1m ago");
    expect(assetDomainOverviewNewestSignalLabel(emptyOverview, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(assetDomainOverviewSummary(overview())).toBe("8 assets · 2.0 KB · 12 versions");
    expect(assetDomainOverviewSummary(emptyOverview)).toBe("0 assets · 0 B · 0 versions");
  });

  it("provides scope-aware empty-state copy", () => {
    expect(assetDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(assetDomainOverviewEmptyDescription(false)).toContain("every project");
  });
});
