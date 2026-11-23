import { describe, expect, it } from "vitest";
import type { OperationDomainOverview, OperationFeedItem } from "../../lib/types";
import {
  buildOperationDomainOverviewOptions,
  DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT,
  hasOperationDomainOverviewData,
  OPERATION_DOMAIN_OVERVIEW_LIMITS,
  OPERATION_DOMAIN_OVERVIEW_STREAMING_FILTERS,
  operationDomainOverviewAsFeed,
  operationDomainOverviewAsStats,
  operationDomainOverviewEmptyDescription,
  operationDomainOverviewGeneratedAtLabel,
  operationDomainOverviewLimitChipLabel,
  operationDomainOverviewProviderCoverage,
  operationDomainOverviewRecentRows,
  operationDomainOverviewStatRows,
  operationDomainOverviewStreamingChipLabel,
  operationDomainOverviewSummary,
  operationDomainOverviewTypeRows,
} from "./operationDomainOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function operation(overrides: Partial<OperationFeedItem> = {}): OperationFeedItem {
  return {
    operation_id: "dataset-prep",
    title: "Dataset Prep",
    description: "  Prepare a training dataset \n with captions ",
    schema_version: "2.0",
    input_types: ["image", "dataset"],
    output_types: ["dataset"],
    settings_count: 3,
    streaming: true,
    provider_ids: ["comfy", "runpod"],
    provider_count: 2,
    ...overrides,
  };
}

function overview(overrides: Partial<OperationDomainOverview> = {}): OperationDomainOverview {
  return {
    counts: {
      total: 4,
      streaming: 2,
      with_provider: 3,
      without_provider: 1,
      total_settings: 9,
      unique_output_types: 2,
    },
    by_output_type: [
      { asset_type: "dataset", operations: 3 },
      { asset_type: "image", operations: 1 },
    ],
    by_input_type: [
      { asset_type: "image", operations: 2 },
      { asset_type: "video", operations: 2 },
    ],
    operations: [operation()],
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

describe("operationDomainOverviewHelpers", () => {
  describe("query options", () => {
    it("uses the router default limit", () => {
      expect(DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT).toBe(5);
      expect(OPERATION_DOMAIN_OVERVIEW_LIMITS).toEqual([5, 10, 25]);
    });

    it("omits unset filters and trims the provider id", () => {
      expect(buildOperationDomainOverviewOptions(undefined, "  ", 10)).toEqual({ limit: 10 });
      expect(
        buildOperationDomainOverviewOptions(false, " local ", 25),
      ).toEqual({ streaming: false, provider_id: "local", limit: 25 });
      expect(buildOperationDomainOverviewOptions(true, undefined, 5)).toEqual({
        streaming: true,
        limit: 5,
      });
    });

    it("labels streaming chips and offers all three modes", () => {
      expect(OPERATION_DOMAIN_OVERVIEW_STREAMING_FILTERS).toEqual([undefined, true, false]);
      expect(operationDomainOverviewStreamingChipLabel(undefined)).toBe("All");
      expect(operationDomainOverviewStreamingChipLabel(true)).toBe("Streaming");
      expect(operationDomainOverviewStreamingChipLabel(false)).toBe("Batch");
      expect(operationDomainOverviewLimitChipLabel(25)).toBe("25");
    });
  });

  describe("canonical projections", () => {
    it("maps whole-scope counts and breakdowns onto OperationStats", () => {
      expect(operationDomainOverviewAsStats(overview())).toEqual({
        total: 4,
        streaming: 2,
        with_provider: 3,
        without_provider: 1,
        total_settings: 9,
        unique_output_types: 2,
        by_output_type: overview().by_output_type,
        by_input_type: overview().by_input_type,
        generated_at: "2026-01-01T00:59:30Z",
      });
    });

    it("uses the whole-scope total for the feed projection, not the page size", () => {
      const feed = operationDomainOverviewAsFeed(overview());
      expect(feed.total).toBe(4);
      expect(feed.items).toHaveLength(1);
      expect(feed.generated_at).toBe("2026-01-01T00:59:30Z");
    });

    it("returns zero-filled canonical models for a missing snapshot", () => {
      expect(operationDomainOverviewAsStats().total).toBe(0);
      expect(operationDomainOverviewAsStats().by_output_type).toEqual([]);
      expect(operationDomainOverviewAsFeed().total).toBe(0);
      expect(operationDomainOverviewAsFeed().items).toEqual([]);
    });

    it("coerces negative, fractional and non-numeric counts defensively", () => {
      const raw = {
        counts: {
          total: -3,
          streaming: 1.9,
          with_provider: Number.NaN,
          without_provider: "x",
          total_settings: Infinity,
          unique_output_types: 2.4,
        },
      } as unknown as OperationDomainOverview;
      const stats = operationDomainOverviewAsStats(raw);
      expect(stats.total).toBe(0);
      expect(stats.streaming).toBe(1);
      expect(stats.with_provider).toBe(0);
      expect(stats.without_provider).toBe(0);
      expect(stats.total_settings).toBe(0);
      expect(stats.unique_output_types).toBe(2);
    });
  });

  describe("stat rows", () => {
    it("renders the canonical cards plus the bounded recent-page card", () => {
      const rows = operationDomainOverviewStatRows(overview());
      expect(rows).toHaveLength(6);
      expect(rows[0]).toMatchObject({ key: "total", label: "Operations", value: "4" });
      expect(rows[1]).toMatchObject({ key: "streaming", value: "2" });
      expect(rows[5]).toMatchObject({ key: "recent", label: "Recent shown", value: "1" });
    });

    it("is fully zero-filled for a missing snapshot", () => {
      const rows = operationDomainOverviewStatRows();
      expect(rows.map((row) => row.value)).toEqual(["0", "0", "0", "0", "0", "0"]);
    });
  });

  describe("breakdown rows", () => {
    it("sorts output and input types count-descending with deterministic ties", () => {
      const out = operationDomainOverviewTypeRows(overview(), "output");
      expect(out.map((row) => row.assetType)).toEqual(["dataset", "image"]);
      expect(out[0]).toMatchObject({ operations: 3, percent: 75, fraction: 0.75 });

      const input = operationDomainOverviewTypeRows(overview(), "input");
      expect(input.map((row) => row.assetType)).toEqual(["image", "video"]);
      expect(input[0]?.label).toBe("Image");
    });

    it("breaks count ties lexicographically", () => {
      const tied = overview({
        by_output_type: [
          { asset_type: "video", operations: 2 },
          { asset_type: "image", operations: 2 },
        ],
      });
      expect(operationDomainOverviewTypeRows(tied).map((row) => row.assetType)).toEqual([
        "image",
        "video",
      ]);
    });

    it("returns empty breakdowns for a missing snapshot", () => {
      expect(operationDomainOverviewTypeRows()).toEqual([]);
      expect(operationDomainOverviewTypeRows(undefined, "input")).toEqual([]);
    });

    it("reports provider coverage shared with the stats panel", () => {
      expect(operationDomainOverviewProviderCoverage(overview())).toMatchObject({
        withProvider: 3,
        withoutProvider: 1,
        coveredPercent: 75,
        tone: "warning",
      });
      expect(operationDomainOverviewProviderCoverage().coveredPercent).toBe(0);
    });
  });

  describe("recent operation rows", () => {
    it("reuses the feed row model and deduplicates preview providers", () => {
      const rows = operationDomainOverviewRecentRows(overview());
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        id: "dataset-prep",
        title: "Dataset Prep",
        description: "  Prepare a training dataset \n with captions ",
        streaming: true,
        streamingLabel: "Streaming",
        providerCount: 2,
        providerPreview: "comfy, runpod",
        inputLabel: "In: Image, Dataset",
        outputLabel: "Out: Dataset",
        settingsLabel: "3 settings",
        versionLabel: "v2.0",
      });
    });

    it("returns no rows for a missing snapshot", () => {
      expect(operationDomainOverviewRecentRows()).toEqual([]);
    });
  });

  describe("states and labels", () => {
    it("detects populated, empty and missing snapshots", () => {
      expect(hasOperationDomainOverviewData(overview())).toBe(true);
      expect(
        hasOperationDomainOverviewData(
          overview({
            counts: {
              total: 0,
              streaming: 0,
              with_provider: 0,
              without_provider: 0,
              total_settings: 0,
              unique_output_types: 0,
            },
            operations: [],
            by_output_type: [],
            by_input_type: [],
          }),
        ),
      ).toBe(false);
      expect(hasOperationDomainOverviewData()).toBe(false);
      expect(hasOperationDomainOverviewData(null)).toBe(false);
    });

    it("derives a one-line whole-scope summary", () => {
      expect(operationDomainOverviewSummary(overview())).toBe("4 operations · 2 streaming · 75% bound");
      expect(operationDomainOverviewSummary()).toBe("0 operations · 0 streaming · 0% bound");
    });

    it("formats the generated-at footer and handles missing timestamps", () => {
      expect(operationDomainOverviewGeneratedAtLabel(overview(), NOW)).toBe("30 seconds ago");
      expect(operationDomainOverviewGeneratedAtLabel(overview({ generated_at: "" }), NOW)).toBe("");
      expect(operationDomainOverviewGeneratedAtLabel(undefined, NOW)).toBe("");
    });

    it("provides scoped empty-state copy", () => {
      expect(operationDomainOverviewEmptyDescription(false)).toContain("authoritative catalog");
      expect(operationDomainOverviewEmptyDescription(true)).toContain("these filters");
    });
  });
});
