import { describe, expect, it } from "vitest";
import type { LineageDomainOverview } from "../../lib/types";
import {
  buildLineageDomainOverviewOptions,
  DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT,
  hasLineageDomainOverviewData,
  LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS,
  lineageDomainOverviewAsFeed,
  lineageDomainOverviewAsStats,
  lineageDomainOverviewEmptyDescription,
  lineageDomainOverviewGeneratedAtLabel,
  lineageDomainOverviewLimitChipLabel,
  lineageDomainOverviewNewestLabel,
  lineageDomainOverviewProjectRows,
  lineageDomainOverviewRecentRows,
  lineageDomainOverviewStatRows,
  lineageDomainOverviewSummary,
  lineageDomainOverviewTypeRows,
} from "./lineageDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");
const P1 = "aaaaaaaa-1111-4111-8111-111111111111";
const P2 = "bbbbbbbb-2222-4222-8222-222222222222";

function overview(overrides: Partial<LineageDomainOverview> = {}): LineageDomainOverview {
  return {
    counts: { total_relationships: 4, total_linked_assets: 6 },
    by_type: [
      { type: "derived_from", count: 2 },
      { type: "variant_of", count: 1 },
      { type: "uses_input", count: 1 },
      { type: "related_to", count: 0 },
      { type: "duplicate_of", count: 0 },
    ],
    by_project: [
      { project_id: P1, relationships: 3 },
      { project_id: P2, relationships: 1 },
    ],
    recent_relationships: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        from_asset_id: "a1111111-1111-4111-8111-111111111111",
        from_asset_name: "Character Base",
        to_asset_id: "a2222222-2222-4222-8222-222222222222",
        to_asset_name: "Character Variant",
        project_id: P1,
        project_name: "A Short Film",
        type: "derived_from",
        created_at: "2026-01-01T00:59:00Z",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        from_asset_id: "a3333333-3333-4333-8333-333333333333",
        from_asset_name: "Concept Art",
        to_asset_id: "a4444444-4444-4444-8444-444444444444",
        to_asset_name: "Unknown asset",
        project_id: P2,
        project_name: "Splat Scene",
        type: "variant_of",
        created_at: "2025-12-31T23:00:00Z",
      },
    ],
    newest_relationship_at: "2026-01-01T00:59:00Z",
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: LineageDomainOverview = {
  counts: { total_relationships: 0, total_linked_assets: 0 },
  by_type: [
    { type: "derived_from", count: 0 },
    { type: "variant_of", count: 0 },
    { type: "uses_input", count: 0 },
    { type: "related_to", count: 0 },
    { type: "duplicate_of", count: 0 },
  ],
  by_project: [],
  recent_relationships: [],
  newest_relationship_at: null,
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested recent page", () => {
    expect(buildLineageDomainOverviewOptions(undefined, 10)).toEqual({ recentLimit: 10 });
  });

  it("builds project-scoped options", () => {
    expect(buildLineageDomainOverviewOptions(P1, 25)).toEqual({
      projectId: P1,
      recentLimit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips", () => {
    expect(DEFAULT_LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMIT).toBe(5);
    expect(LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS).toEqual([5, 10, 25]);
    expect(LINEAGE_DOMAIN_OVERVIEW_RECENT_LIMITS.map(lineageDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps counts/breakdowns onto the LineageStats view model", () => {
    expect(lineageDomainOverviewAsStats(overview())).toEqual({
      total_relationships: 4,
      total_linked_assets: 6,
      by_type: overview().by_type,
      by_project: overview().by_project,
      newest_relationship_at: "2026-01-01T00:59:00Z",
      generated_at: "2026-01-01T01:00:00Z",
    });
  });

  it("maps the recent page onto the LineageFeed view model with a whole-scope total", () => {
    const feed = lineageDomainOverviewAsFeed(overview());
    expect(feed.total).toBe(4);
    expect(feed.items).toEqual(overview().recent_relationships);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("is zero-filled and render-safe without a snapshot", () => {
    expect(lineageDomainOverviewAsStats(undefined)).toEqual({
      total_relationships: 0,
      total_linked_assets: 0,
      by_type: [],
      by_project: [],
      newest_relationship_at: null,
      generated_at: "",
    });
    expect(lineageDomainOverviewAsFeed(null)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });
});

describe("display rows", () => {
  it("derives four headline cards including the bounded recent page size", () => {
    const cards = lineageDomainOverviewStatRows(overview());
    expect(cards.map((card) => card.key)).toEqual([
      "relationships",
      "assets",
      "types",
      "recent",
    ]);
    expect(cards.map((card) => card.value)).toEqual(["4", "6", "3", "2"]);
  });

  it("derives zero-filled headline cards without a snapshot", () => {
    expect(lineageDomainOverviewStatRows(undefined).map((card) => card.value)).toEqual([
      "0",
      "0",
      "0",
      "0",
    ]);
  });

  it("keeps the canonical relationship-type order and shares", () => {
    const rows = lineageDomainOverviewTypeRows(overview());
    expect(rows.map((row) => row.type)).toEqual([
      "derived_from",
      "variant_of",
      "uses_input",
      "related_to",
      "duplicate_of",
    ]);
    expect(rows.map((row) => row.count)).toEqual([2, 1, 1, 0, 0]);
    expect(rows[0]?.fraction).toBe(0.5);
    expect(rows[0]?.percent).toBe(50);
  });

  it("zero-fills all five types for an empty snapshot", () => {
    const rows = lineageDomainOverviewTypeRows(emptyOverview);
    expect(rows).toHaveLength(5);
    expect(rows.every((row) => row.count === 0 && row.fraction === 0)).toBe(true);
  });

  it("orders project rows by descending relationships then id and honors the limit", () => {
    expect(lineageDomainOverviewProjectRows(overview()).map((row) => row.projectId)).toEqual([
      P1,
      P2,
    ]);
    expect(lineageDomainOverviewProjectRows(overview(), 1).map((row) => row.projectId)).toEqual([
      P1,
    ]);
  });

  it("derives render-ready recent rows reusing the feed labels and tones", () => {
    const rows = lineageDomainOverviewRecentRows(overview(), NOW);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      fromAssetName: "Character Base",
      toAssetName: "Character Variant",
      projectName: "A Short Film",
      type: "derived_from",
      typeLabel: "Derived from",
      relativeTime: "1 minute ago",
    });
    expect(rows[1]?.hasTarget).toBe(false);
  });

  it("returns no recent rows without a snapshot", () => {
    expect(lineageDomainOverviewRecentRows(undefined, NOW)).toEqual([]);
  });
});

describe("state flags and labels", () => {
  it("detects populated vs empty snapshots", () => {
    expect(hasLineageDomainOverviewData(overview())).toBe(true);
    expect(hasLineageDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasLineageDomainOverviewData(undefined)).toBe(false);
  });

  it("derives generated-at and newest-relationship recency labels", () => {
    expect(lineageDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("now");
    expect(lineageDomainOverviewNewestLabel(overview(), NOW)).toBe("1 minute ago");
    expect(lineageDomainOverviewNewestLabel(emptyOverview, NOW)).toBe("");
  });

  it("derives a one-line whole-scope summary", () => {
    expect(lineageDomainOverviewSummary(overview())).toBe(
      "4 relationships · 6 linked assets",
    );
    expect(lineageDomainOverviewSummary(undefined)).toBe("0 relationships · 0 linked assets");
  });

  it("uses scope-aware empty copy", () => {
    expect(lineageDomainOverviewEmptyDescription(true)).toContain("this project");
    expect(lineageDomainOverviewEmptyDescription(false)).toContain("workspace");
  });
});
