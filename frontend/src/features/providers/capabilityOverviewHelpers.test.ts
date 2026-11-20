import { describe, expect, it } from "vitest";
import type { CapabilityMatch } from "../../lib/catalog";
import type { CapabilityOverview, CapabilityProvider } from "../../lib/types";
import {
  capabilityHumanLabel,
  capabilityOptionLabel,
  capabilityOverviewCoverage,
  capabilityOverviewCounts,
  capabilityOverviewGeneratedAtLabel,
  capabilityOverviewHealth,
  capabilityOverviewIdentity,
  capabilityOverviewProviderRows,
  capabilityOverviewSchemaMatchCount,
  capabilityOverviewSchemaVersions,
  capabilityOverviewStatRows,
  capabilityOverviewSummaryLabel,
  capabilityPickerOptions,
  hasCapabilityOverviewData,
} from "./capabilityOverviewHelpers";

const NOW = Date.parse("2026-01-01T01:00:00Z");

function provider(overrides: Partial<CapabilityProvider> = {}): CapabilityProvider {
  return {
    provider_id: "local-comfyui",
    name: "Local ComfyUI",
    location: "local",
    status: "available",
    schema_versions: ["1.0"],
    schema_match: true,
    ...overrides,
  };
}

function overview(overrides: Partial<CapabilityOverview> = {}): CapabilityOverview {
  return {
    operation_id: "text-to-image",
    in_catalog: true,
    catalog_title: "Text to Image",
    catalog_version: "1.0",
    providers: [
      provider(),
      provider({
        provider_id: "cloud-render",
        name: "Cloud Render",
        location: "cloud",
        status: "degraded",
        schema_versions: ["1.0", "2.0"],
        schema_match: false,
      }),
    ],
    counts: {
      total_providers: 2,
      available: 1,
      degraded: 1,
      unavailable: 0,
      locations: 2,
      schema_versions: 2,
    },
    generated_at: "2026-01-01T00:59:30Z",
    ...overrides,
  };
}

function match(operationId: string): CapabilityMatch {
  return {
    provider_id: "local-comfyui",
    provider_name: "Local ComfyUI",
    location: "local",
    status: "available",
    operation_id: operationId,
    schema_versions: ["1.0"],
  };
}

describe("capabilityOverviewCounts", () => {
  it("returns authoritative counts", () => {
    expect(capabilityOverviewCounts(overview())).toEqual({
      total_providers: 2,
      available: 1,
      degraded: 1,
      unavailable: 0,
      locations: 2,
      schema_versions: 2,
    });
  });

  it("zero-fills missing and malformed snapshots", () => {
    expect(capabilityOverviewCounts()).toEqual({
      total_providers: 0,
      available: 0,
      degraded: 0,
      unavailable: 0,
      locations: 0,
      schema_versions: 0,
    });
    expect(capabilityOverviewCounts({ ...overview(), counts: { total_providers: -3 } as never }).total_providers).toBe(0);
  });
});

describe("capabilityOverviewIdentity", () => {
  it("derives catalog binding labels for a catalogued capability", () => {
    expect(capabilityOverviewIdentity(overview())).toEqual({
      operationIdLabel: "text-to-image",
      titleLabel: "Text to Image",
      catalogVersionLabel: "1.0",
      catalogLabel: "In catalog",
      catalogTone: "info",
    });
  });

  it("falls back to a humanized id and marks provider-only capabilities", () => {
    const identity = capabilityOverviewIdentity(overview({ in_catalog: false, catalog_title: null, catalog_version: null }));
    expect(identity.titleLabel).toBe("Text to image");
    expect(identity.catalogVersionLabel).toBe("—");
    expect(identity.catalogLabel).toBe("Provider-only");
    expect(identity.catalogTone).toBe("warning");
  });

  it("is render-safe for a missing snapshot", () => {
    expect(capabilityOverviewIdentity().operationIdLabel).toBe("—");
  });
});

describe("labels", () => {
  it("humanizes operation ids and builds picker labels", () => {
    expect(capabilityHumanLabel("text-to-image")).toBe("Text to image");
    expect(capabilityHumanLabel("")).toBe("Unknown capability");
    expect(capabilityOptionLabel("text-to-image")).toBe("Text to image · text-to-image");
  });

  it("derives sorted, deduplicated picker options", () => {
    expect(capabilityPickerOptions([match("video-gen"), match("text-to-image"), match("video-gen")])).toEqual([
      "text-to-image",
      "video-gen",
    ]);
  });

  it("formats a relative generated-at label only when present", () => {
    expect(capabilityOverviewGeneratedAtLabel(overview(), NOW)).not.toBe("");
    expect(capabilityOverviewGeneratedAtLabel(overview({ generated_at: "" }), NOW)).toBe("");
  });
});

describe("capabilityOverviewStatRows", () => {
  it("exposes four stable headline counters", () => {
    const rows = capabilityOverviewStatRows(overview());
    expect(rows.map((row) => [row.key, row.value])).toEqual([
      ["providers", "2"],
      ["available", "1"],
      ["locations", "2"],
      ["versions", "2"],
    ]);
  });
});

describe("capabilityOverviewProviderRows", () => {
  it("sorts providers by id and derives badges/schema state", () => {
    const rows = capabilityOverviewProviderRows(overview());
    expect(rows.map((row) => row.providerId)).toEqual(["cloud-render", "local-comfyui"]);
    const cloud = rows[0]!;
    expect(cloud.locationLabel).toBe("Cloud");
    expect(cloud.statusLabel).toBe("Degraded");
    expect(cloud.statusTone).toBe("warning");
    expect(cloud.advertisedLabel).toBe("1.0, 2.0");
    expect(cloud.drift).toBe(true);
    expect(cloud.schemaLabel).toBe("Drift");
    expect(cloud.schemaTone).toBe("warning");
    expect(rows[1]!.schemaLabel).toBe("Match");
    expect(rows[1]!.schemaTone).toBe("success");
  });

  it("deduplicates advertised versions and tolerates missing snapshots", () => {
    const rows = capabilityOverviewProviderRows(
      overview({
        providers: [provider({ schema_versions: ["1.0", "1.0", ""] })],
      }),
    );
    expect(rows[0]!.advertisedLabel).toBe("1.0");
    expect(capabilityOverviewProviderRows()).toEqual([]);
  });

  it("uses fallbacks for unknown provider fields", () => {
    const rows = capabilityOverviewProviderRows(
      overview({
        providers: [
          provider({
            provider_id: "",
            name: "",
            schema_versions: [],
            location: undefined,
            status: undefined,
          }),
        ],
      }),
    );
    expect(rows[0]!.nameLabel).toBe("Unknown provider");
    expect(rows[0]!.locationLabel).toBe("Unknown");
    expect(rows[0]!.statusLabel).toBe("Unknown");
    expect(rows[0]!.advertisedLabel).toBe("—");
  });
});

describe("capabilityOverviewSchemaVersions", () => {
  it("returns sorted, deduplicated advertised versions", () => {
    expect(capabilityOverviewSchemaVersions(overview())).toEqual(["1.0", "2.0"]);
    expect(capabilityOverviewSchemaVersions()).toEqual([]);
  });
});

describe("capabilityOverviewHealth", () => {
  it("derives shares of the provider total", () => {
    const health = capabilityOverviewHealth(overview());
    expect(health.map((slice) => [slice.key, slice.count, slice.percent])).toEqual([
      ["available", 1, 50],
      ["degraded", 1, 50],
      ["unavailable", 0, 0],
    ]);
    expect(health[0]!.fraction).toBeCloseTo(0.5);
  });

  it("does not divide by zero on empty snapshots", () => {
    for (const slice of capabilityOverviewHealth()) {
      expect(slice.percent).toBe(0);
      expect(slice.fraction).toBe(0);
    }
  });
});

describe("capabilityOverviewCoverage", () => {
  it("counts schema matches and clamps coverage", () => {
    expect(capabilityOverviewSchemaMatchCount(overview())).toBe(1);
    expect(capabilityOverviewCoverage(overview())).toEqual({ matched: 1, total: 2, fraction: 0.5, percent: 50 });
  });

  it("is zero-filled with no providers", () => {
    expect(capabilityOverviewCoverage(overview({ providers: [] }))).toEqual({ matched: 0, total: 0, fraction: 0, percent: 0 });
  });
});

describe("capabilityOverviewSummaryLabel + hasCapabilityOverviewData", () => {
  it("builds a one-line summary", () => {
    expect(capabilityOverviewSummaryLabel(overview())).toBe("2 providers · 1/2 schema matches");
    expect(capabilityOverviewSummaryLabel()).toBe("");
  });

  it("detects populated, catalog-only and empty snapshots", () => {
    expect(hasCapabilityOverviewData(overview())).toBe(true);
    expect(hasCapabilityOverviewData(overview({ providers: [], in_catalog: true }))).toBe(true);
    expect(hasCapabilityOverviewData(overview({ providers: [], in_catalog: false }))).toBe(false);
    expect(hasCapabilityOverviewData()).toBe(false);
  });
});
