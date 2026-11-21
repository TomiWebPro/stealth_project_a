import { describe, expect, it } from "vitest";
import type { CapabilityFeed, CapabilityFeedItem } from "../../lib/types";
import {
  CAPABILITY_FEED_LOCATION_FILTERS,
  CAPABILITY_FEED_STATUS_FILTERS,
  advertisedVersionsPreview,
  buildCapabilityFeedOptions,
  capabilityFeedEmptyDescription,
  capabilityFeedGeneratedAtLabel,
  capabilityFeedLocationChipLabel,
  capabilityFeedRows,
  capabilityFeedStatusChipLabel,
  capabilityFeedSummary,
  capabilityHealthLabel,
  capabilityProviderLabel,
} from "./capabilityFeedHelpers";

const NOW = Date.parse("2026-11-21T12:00:00Z");
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function item(overrides: Partial<CapabilityFeedItem> = {}): CapabilityFeedItem {
  return {
    operation_id: "text-to-image",
    in_catalog: true,
    catalog_title: "Text to image",
    catalog_version: "1.0",
    provider_ids: ["local-comfyui", "cloud-render"],
    provider_count: 2,
    advertised_versions: ["1.0", "2.0"],
    available: 1,
    degraded: 1,
    unavailable: 0,
    schema_match: true,
    ...overrides,
  };
}

function feed(
  items: readonly CapabilityFeedItem[],
  overrides: Partial<CapabilityFeed> = {},
): CapabilityFeed {
  return { items: [...items], total: items.length, generated_at: ago(1), ...overrides };
}

describe("capability feed display helpers (C315/C316/C317 follow-up)", () => {
  it("treats a missing or empty feed as no rows", () => {
    expect(capabilityFeedRows(undefined)).toEqual([]);
    expect(capabilityFeedRows(feed([]))).toEqual([]);
    expect(capabilityFeedRows({ total: 4, generated_at: ago(1) })).toEqual([]);
  });

  it("maps canonical capabilities to render-ready rows without reordering them", () => {
    const rows = capabilityFeedRows(
      feed([
        item(),
        item({
          operation_id: "provider-only-op",
          in_catalog: false,
          catalog_title: null,
          catalog_version: null,
          provider_ids: ["local-comfyui"],
          provider_count: 1,
          advertised_versions: [],
          available: 0,
          degraded: 0,
          unavailable: 1,
          schema_match: false,
        }),
      ]),
    );
    expect(rows.map((row) => row.operationId)).toEqual(["text-to-image", "provider-only-op"]);
    expect(rows[0]).toMatchObject({
      title: "Text to image",
      inCatalog: true,
      catalogBadge: "In catalog",
      catalogTone: "info",
      version: "1.0",
      advertisedPreview: "1.0, 2.0",
      providerCount: 2,
      providerLabel: "2 providers",
      healthLabel: "1 available · 1 degraded",
      schemaLabel: "Schema match",
      schemaTone: "success",
    });
    expect(rows[1]).toMatchObject({
      title: "Provider Only Op",
      catalogBadge: "Provider-only",
      catalogTone: "warning",
      version: "—",
      advertisedPreview: "No advertised versions",
      providerLabel: "1 provider",
      healthLabel: "1 unavailable",
      schemaLabel: "No catalog spec",
      schemaTone: "neutral",
    });
  });

  it("flags catalog schema drift separately from provider-only capabilities", () => {
    const [row] = capabilityFeedRows(feed([item({ schema_match: false })]));
    expect(row).toMatchObject({ schemaLabel: "Schema drift", schemaTone: "warning" });
  });

  it("derives version, provider and health labels", () => {
    expect(advertisedVersionsPreview(["1", "2", "3", "4"])).toBe("1, 2, 3 +1 more");
    expect(advertisedVersionsPreview([])).toBe("No advertised versions");
    expect(capabilityProviderLabel(0)).toBe("Unadvertised");
    expect(capabilityProviderLabel(1)).toBe("1 provider");
    expect(capabilityHealthLabel(item({ available: 0, degraded: 0, unavailable: 0 }))).toBe(
      "No health signals",
    );
  });

  it("summarizes empty, single and multiple capabilities and honours the total", () => {
    expect(capabilityFeedSummary([])).toBe("No capabilities in this feed");
    expect(capabilityFeedSummary(capabilityFeedRows(feed([item()])))).toContain(
      "1 capability · 1 advertised",
    );
    expect(
      capabilityFeedSummary(capabilityFeedRows(feed([item(), item({ operation_id: "second" })]))),
    ).toContain("2 capabilities");
    expect(capabilityFeedSummary(capabilityFeedRows(feed([item()], { total: 9 })), 9)).toContain(
      "9 capabilities",
    );
  });

  it("formats the generated-at footer and tolerates a missing feed", () => {
    expect(capabilityFeedGeneratedAtLabel(feed([]), NOW)).toBe("1 minute ago");
    expect(capabilityFeedGeneratedAtLabel(undefined, NOW)).toBe("");
  });

  it("derives filter-aware empty copy and chip labels", () => {
    expect(capabilityFeedEmptyDescription(false)).toContain("Catalog operations");
    expect(capabilityFeedEmptyDescription(true)).toContain("match these filters");
    expect(capabilityFeedLocationChipLabel(undefined)).toBe("All");
    expect(capabilityFeedLocationChipLabel("cloud")).toBe("Cloud");
    expect(capabilityFeedStatusChipLabel(undefined)).toBe("All");
    expect(capabilityFeedStatusChipLabel("degraded")).toBe("Degraded");
    expect(CAPABILITY_FEED_LOCATION_FILTERS[0]).toBeUndefined();
    expect(CAPABILITY_FEED_STATUS_FILTERS[0]).toBeUndefined();
  });

  it("builds hook options from the active scope and page size", () => {
    expect(buildCapabilityFeedOptions(undefined, undefined, 25)).toEqual({ limit: 25 });
    expect(buildCapabilityFeedOptions("cloud", undefined, 10)).toEqual({
      location: "cloud",
      limit: 10,
    });
    expect(buildCapabilityFeedOptions("local", "available", 50)).toEqual({
      location: "local",
      status: "available",
      limit: 50,
    });
  });
});
