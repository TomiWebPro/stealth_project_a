import { describe, expect, it } from "vitest";
import type { ProviderDomainOverview, ProviderFeedItem } from "../../lib/types";
import {
  buildProviderDomainOverviewOptions,
  DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT,
  hasProviderDomainOverviewData,
  PROVIDER_DOMAIN_OVERVIEW_LIMITS,
  providerDomainOverviewAsFeed,
  providerDomainOverviewAsStats,
  providerDomainOverviewEmptyDescription,
  providerDomainOverviewGeneratedAtLabel,
  providerDomainOverviewLimitChipLabel,
  providerDomainOverviewLocationRows,
  providerDomainOverviewOperationRows,
  providerDomainOverviewRecentRows,
  providerDomainOverviewStatRows,
  providerDomainOverviewStatusRows,
  providerDomainOverviewSummary,
} from "./providerDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function provider(id: string, overrides: Partial<ProviderFeedItem> = {}): ProviderFeedItem {
  return {
    provider_id: id,
    name: `Provider ${id.slice(0, 4)}`,
    location: "local",
    status: "available",
    operation_ids: ["text-to-image", "image-to-video"],
    capability_count: 2,
    ...overrides,
  };
}

function overview(overrides: Partial<ProviderDomainOverview> = {}): ProviderDomainOverview {
  return {
    counts: {
      total_providers: 3,
      available: 2,
      degraded: 1,
      unavailable: 0,
      total_capabilities: 7,
      unique_operations: 4,
    },
    by_status: [
      { status: "available", count: 2 },
      { status: "degraded", count: 1 },
      { status: "unavailable", count: 0 },
    ],
    by_location: [
      { location: "local", count: 2 },
      { location: "studio", count: 1 },
      { location: "cloud", count: 0 },
    ],
    by_operation: [
      { operation_id: "text-to-image", providers: 2, available: 2 },
      { operation_id: "image-to-video", providers: 1, available: 0 },
    ],
    providers: [
      provider("11111111-1111-4111-8111-111111111111"),
      provider("22222222-2222-4222-8222-222222222222", {
        name: "Cloud Render",
        location: "cloud",
        status: "degraded",
        operation_ids: ["lora-train"],
        capability_count: 1,
      }),
    ],
    generated_at: "2026-01-01T01:00:00Z",
    ...overrides,
  };
}

const emptyOverview: ProviderDomainOverview = {
  counts: {
    total_providers: 0,
    available: 0,
    degraded: 0,
    unavailable: 0,
    total_capabilities: 0,
    unique_operations: 0,
  },
  by_status: [],
  by_location: [],
  by_operation: [],
  providers: [],
  generated_at: "2026-01-01T01:00:00Z",
};

describe("query options and chip constants", () => {
  it("builds unscoped options with the requested page size", () => {
    expect(buildProviderDomainOverviewOptions(undefined, undefined, 10)).toEqual({ limit: 10 });
  });

  it("builds scoped options from the active filters", () => {
    expect(buildProviderDomainOverviewOptions("cloud", "degraded", 25)).toEqual({
      location: "cloud",
      status: "degraded",
      limit: 25,
    });
  });

  it("exposes a bounded default and stable page-size chips within the router bound", () => {
    expect(DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT).toBe(5);
    expect(PROVIDER_DOMAIN_OVERVIEW_LIMITS).toEqual([5, 10, 25]);
    for (const value of PROVIDER_DOMAIN_OVERVIEW_LIMITS) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(50);
    }
    expect(PROVIDER_DOMAIN_OVERVIEW_LIMITS.map(providerDomainOverviewLimitChipLabel)).toEqual([
      "5",
      "10",
      "25",
    ]);
  });
});

describe("canonical view-model bridges", () => {
  it("maps whole-scope counts/breakdowns onto the ProviderStats view model", () => {
    const stats = providerDomainOverviewAsStats(overview());
    expect(stats).toMatchObject({
      total: 3,
      available: 2,
      degraded: 1,
      unavailable: 0,
      total_capabilities: 7,
      unique_operations: 4,
      generated_at: "2026-01-01T01:00:00Z",
    });
    expect(stats.by_status).toHaveLength(3);
    expect(stats.by_location).toHaveLength(3);
    expect(stats.by_operation).toHaveLength(2);
  });

  it("zero-fills every ProviderStats field for a missing snapshot", () => {
    expect(providerDomainOverviewAsStats(undefined)).toEqual({
      total: 0,
      available: 0,
      degraded: 0,
      unavailable: 0,
      total_capabilities: 0,
      unique_operations: 0,
      by_status: [],
      by_location: [],
      by_operation: [],
      generated_at: "",
    });
  });

  it("sanitizes non-finite and negative counts", () => {
    const stats = providerDomainOverviewAsStats({
      ...emptyOverview,
      counts: {
        total_providers: -3,
        available: Number.NaN,
        degraded: 2.9,
        unavailable: 0,
        total_capabilities: Number.POSITIVE_INFINITY,
        unique_operations: 1,
      },
    });
    expect(stats.total).toBe(0);
    expect(stats.available).toBe(0);
    expect(stats.degraded).toBe(2);
    expect(stats.total_capabilities).toBe(0);
  });

  it("maps the bounded provider page onto the ProviderFeed view model with a whole-scope total", () => {
    const feed = providerDomainOverviewAsFeed(overview());
    expect(feed.items).toHaveLength(2);
    expect(feed.total).toBe(3);
    expect(feed.generated_at).toBe("2026-01-01T01:00:00Z");
  });

  it("zero-fills the feed bridge when the page is absent", () => {
    expect(providerDomainOverviewAsFeed(undefined)).toEqual({
      items: [],
      total: 0,
      generated_at: "",
    });
  });
});

describe("render-ready rows", () => {
  it("offers the four fleet cards plus a recent-shown card", () => {
    const rows = providerDomainOverviewStatRows(overview());
    expect(rows.map((row) => row.key)).toEqual([
      "total",
      "available",
      "capabilities",
      "operations",
      "recent",
    ]);
    expect(rows.find((row) => row.key === "total")?.value).toBe("3");
    expect(rows.find((row) => row.key === "recent")?.value).toBe("2");
  });

  it("reports zero recent providers for a missing snapshot", () => {
    expect(providerDomainOverviewStatRows(undefined).find((row) => row.key === "recent")?.value).toBe(
      "0",
    );
  });

  it("keeps the zero-filled three-status and three-location breakdowns", () => {
    expect(providerDomainOverviewStatusRows(overview()).map((row) => row.status)).toEqual([
      "available",
      "degraded",
      "unavailable",
    ]);
    expect(providerDomainOverviewStatusRows(undefined).every((row) => row.count === 0)).toBe(true);
    expect(providerDomainOverviewLocationRows(overview()).map((row) => row.location)).toEqual([
      "local",
      "studio",
      "cloud",
    ]);
    expect(providerDomainOverviewLocationRows(undefined).every((row) => row.count === 0)).toBe(true);
  });

  it("keeps busiest-first operation coverage shared with the stats panel", () => {
    const rows = providerDomainOverviewOperationRows(overview());
    expect(rows.map((row) => row.operationId)).toEqual(["text-to-image", "image-to-video"]);
    expect(rows[0]).toMatchObject({ providers: 2, available: 2, availabilityPercent: 100 });
    expect(providerDomainOverviewOperationRows(undefined)).toEqual([]);
  });

  it("maps the provider page to render-ready feed rows in feed order", () => {
    const rows = providerDomainOverviewRecentRows(overview());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Provider 1111",
      location: "local",
      status: "available",
    });
    expect(providerDomainOverviewRecentRows(undefined)).toEqual([]);
  });
});

describe("state and labels", () => {
  it("detects populated and empty snapshots", () => {
    expect(hasProviderDomainOverviewData(overview())).toBe(true);
    expect(hasProviderDomainOverviewData(emptyOverview)).toBe(false);
    expect(hasProviderDomainOverviewData(undefined)).toBe(false);
  });

  it("derives a one-line summary from whole-scope counters", () => {
    expect(providerDomainOverviewSummary(overview())).toBe(
      "3 providers · 2 available · 4 unique operations",
    );
    expect(providerDomainOverviewSummary(undefined)).toBe(
      "0 providers · 0 available · 0 unique operations",
    );
  });

  it("derives a relative generated-at label, empty when absent", () => {
    expect(providerDomainOverviewGeneratedAtLabel(overview(), NOW)).toBeTruthy();
    expect(providerDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("gives scope-aware empty-state copy", () => {
    expect(providerDomainOverviewEmptyDescription(true)).toContain("filters");
    expect(providerDomainOverviewEmptyDescription(false)).toContain("registry");
  });
});
