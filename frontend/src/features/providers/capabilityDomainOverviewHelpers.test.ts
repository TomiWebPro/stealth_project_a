import { describe, expect, it } from "vitest";
import type {
  CapabilityDomainOverview,
  CapabilityFeedItem,
} from "../../lib/types";
import {
  buildCapabilityDomainOverviewOptions,
  CAPABILITY_DOMAIN_OVERVIEW_LIMITS,
  capabilityDomainOverviewAdvertisementCoverage,
  capabilityDomainOverviewAsFeed,
  capabilityDomainOverviewAsStats,
  capabilityDomainOverviewEmptyDescription,
  capabilityDomainOverviewGeneratedAtLabel,
  capabilityDomainOverviewLimitChipLabel,
  capabilityDomainOverviewLocationRows,
  capabilityDomainOverviewRecentRows,
  capabilityDomainOverviewSchemaCoverage,
  capabilityDomainOverviewStatRows,
  capabilityDomainOverviewStatusRows,
  capabilityDomainOverviewSummary,
  DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT,
  hasCapabilityDomainOverviewData,
} from "./capabilityDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function capability(overrides: Partial<CapabilityFeedItem> = {}): CapabilityFeedItem {
  return {
    operation_id: "dataset-prep",
    in_catalog: true,
    catalog_title: "Dataset Prep",
    catalog_version: "2.0",
    provider_ids: ["comfy", "runpod"],
    provider_count: 2,
    advertised_versions: ["1.0", "2.0"],
    available: 1,
    degraded: 1,
    unavailable: 0,
    schema_match: true,
    ...overrides,
  };
}

function overview(overrides: Partial<CapabilityDomainOverview> = {}): CapabilityDomainOverview {
  return {
    counts: {
      total: 5,
      in_catalog: 4,
      provider_only: 1,
      advertised: 3,
      unadvertised: 2,
      schema_aligned: 2,
      schema_drifted: 1,
    },
    by_status: [
      { status: "available", count: 4 },
      { status: "degraded", count: 1 },
      { status: "unavailable", count: 0 },
    ],
    by_location: [
      { location: "local", count: 3 },
      { location: "cloud", count: 2 },
    ],
    capabilities: [capability()],
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("capabilityDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit and the offered page-size chips", () => {
      expect(DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT).toBe(5);
      expect(CAPABILITY_DOMAIN_OVERVIEW_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits unset filters", () => {
      expect(buildCapabilityDomainOverviewOptions(undefined, undefined, 10)).toEqual({ limit: 10 });
      expect(buildCapabilityDomainOverviewOptions("cloud", undefined, 5)).toEqual({
        location: "cloud",
        limit: 5,
      });
      expect(buildCapabilityDomainOverviewOptions("local", "degraded", 25)).toEqual({
        location: "local",
        status: "degraded",
        limit: 25,
      });
    });

    it("labels page-size chips", () => {
      expect(capabilityDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto CapabilityStats", () => {
      expect(capabilityDomainOverviewAsStats(overview())).toEqual({
        total: 5,
        in_catalog: 4,
        provider_only: 1,
        advertised: 3,
        unadvertised: 2,
        schema_aligned: 2,
        schema_drifted: 1,
        by_status: overview().by_status,
        by_location: overview().by_location,
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope total for the feed projection, not the page size", () => {
      const feed = capabilityDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(5);
      expect(feed.items).toHaveLength(1);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(capabilityDomainOverviewAsStats().total).toBe(0);
      expect(capabilityDomainOverviewAsStats().by_status).toEqual([]);
      expect(capabilityDomainOverviewAsStats().by_location).toEqual([]);
      expect(capabilityDomainOverviewAsFeed().total).toBe(0);
      expect(capabilityDomainOverviewAsFeed().items).toEqual([]);
    });

    it("coerces negative, fractional and non-numeric counts defensively", () => {
      const raw = {
        counts: {
          total: -3,
          in_catalog: 1.9,
          provider_only: Number.NaN,
          advertised: "x",
          unadvertised: Infinity,
          schema_aligned: 2.4,
          schema_drifted: null,
        },
      } as unknown as CapabilityDomainOverview;
      const stats = capabilityDomainOverviewAsStats(raw);
      expect(stats.total).toBe(0);
      expect(stats.in_catalog).toBe(1);
      expect(stats.provider_only).toBe(0);
      expect(stats.advertised).toBe(0);
      expect(stats.unadvertised).toBe(0);
      expect(stats.schema_aligned).toBe(2);
      expect(stats.schema_drifted).toBe(0);
    });
  });

  describe("stat rows", () => {
    it("renders the canonical cards plus the bounded recent-page card", () => {
      const rows = capabilityDomainOverviewStatRows(overview());
      expect(rows).toHaveLength(5);
      expect(rows[0]).toMatchObject({ key: "total", label: "Total capabilities", value: "5" });
      expect(rows[1]).toMatchObject({ key: "in_catalog", value: "4" });
      expect(rows[4]).toMatchObject({ key: "recent", label: "Recent shown", value: "1" });
    });

    it("is fully zero-filled for a missing snapshot", () => {
      expect(capabilityDomainOverviewStatRows().map((row) => row.value)).toEqual([
        "0",
        "0",
        "0",
        "0",
        "0",
      ]);
    });
  });

  describe("breakdown and coverage rows", () => {
    it("returns zero-filled provider-health and location distributions", () => {
      expect(capabilityDomainOverviewStatusRows(overview())).toMatchObject([
        { key: "available", count: 4, percent: 80 },
        { key: "degraded", count: 1, percent: 20 },
        { key: "unavailable", count: 0, percent: 0 },
      ]);
      expect(capabilityDomainOverviewLocationRows(overview())).toMatchObject([
        { key: "local", count: 3, percent: 60 },
        { key: "studio", count: 0, percent: 0 },
        { key: "cloud", count: 2, percent: 40 },
      ]);
    });

    it("returns empty breakdowns for a missing snapshot", () => {
      expect(capabilityDomainOverviewStatusRows()).toHaveLength(3);
      expect(capabilityDomainOverviewStatusRows()[0]?.count).toBe(0);
      expect(capabilityDomainOverviewLocationRows()).toHaveLength(3);
      expect(capabilityDomainOverviewLocationRows()[0]?.count).toBe(0);
    });

    it("shares the schema and advertisement coverage with the stats panel", () => {
      expect(capabilityDomainOverviewSchemaCoverage(overview())).toMatchObject({
        matched: 2,
        other: 1,
        percent: 67,
      });
      expect(capabilityDomainOverviewAdvertisementCoverage(overview())).toMatchObject({
        matched: 3,
        other: 2,
        percent: 60,
      });
      expect(capabilityDomainOverviewSchemaCoverage().matched).toBe(0);
    });
  });

  describe("recent capability rows", () => {
    it("reuses the canonical feed row model", () => {
      const rows = capabilityDomainOverviewRecentRows(overview());
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        operationId: "dataset-prep",
        title: "Dataset Prep",
        catalogBadge: "In catalog",
        version: "2.0",
        providerCount: 2,
        providerLabel: "2 providers",
        schemaLabel: "Schema match",
      });
    });

    it("returns no rows for a missing snapshot", () => {
      expect(capabilityDomainOverviewRecentRows()).toEqual([]);
    });
  });

  describe("states and labels", () => {
    it("detects populated, empty and missing snapshots", () => {
      expect(hasCapabilityDomainOverviewData(overview())).toBe(true);
      expect(
        hasCapabilityDomainOverviewData(
          overview({
            counts: {
              total: 0,
              in_catalog: 0,
              provider_only: 0,
              advertised: 0,
              unadvertised: 0,
              schema_aligned: 0,
              schema_drifted: 0,
            },
            by_status: [],
            by_location: [],
            capabilities: [],
          }),
        ),
      ).toBe(false);
      expect(hasCapabilityDomainOverviewData()).toBe(false);
      expect(hasCapabilityDomainOverviewData(null)).toBe(false);
    });

    it("derives a one-line whole-scope summary", () => {
      expect(capabilityDomainOverviewSummary(overview())).toBe(
        "5 capabilities · 4 in catalog · 67% schema match",
      );
      expect(capabilityDomainOverviewSummary()).toBe(
        "0 capabilities · 0 in catalog · 0% schema match",
      );
    });

    it("formats the generated-at footer and handles missing timestamps", () => {
      expect(capabilityDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(capabilityDomainOverviewGeneratedAtLabel(overview({ generated_at: "" }), NOW)).toBe("");
      expect(capabilityDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    });

    it("provides scoped empty-state copy", () => {
      expect(capabilityDomainOverviewEmptyDescription(false)).toContain("Catalog operations");
      expect(capabilityDomainOverviewEmptyDescription(true)).toContain("active filters");
    });
  });
});
