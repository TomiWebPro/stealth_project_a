import { describe, expect, it } from "vitest";

import { deriveCapabilityStats } from "./capabilityStats";
import { OPERATION_CATALOG, PROVIDERS, REFERENCE_NOW } from "./mock/data";
import type { OperationCatalog, Provider } from "./types";

function provider(overrides: Partial<Provider> = {}): Provider {
  return {
    id: "prov_test",
    name: "Test Provider",
    location: "local",
    status: "available",
    capabilities: [],
    metadata: {},
    ...overrides,
  };
}

function catalog(): OperationCatalog {
  return {
    version: "v1",
    operations: [
      { id: "text-to-image", title: "Text to image", schema_version: "v1" },
      { id: "upscale", title: "Upscale", schema_version: "v2" },
      { id: "drift-op", title: "Drift", schema_version: "v3" },
    ],
  };
}

describe("deriveCapabilityStats", () => {
  it("zero-fills every metric and breakdown for an empty catalog and no providers", () => {
    expect(deriveCapabilityStats([], { version: "v1", operations: [] }, REFERENCE_NOW)).toEqual({
      total: 0,
      in_catalog: 0,
      provider_only: 0,
      advertised: 0,
      unadvertised: 0,
      schema_aligned: 0,
      schema_drifted: 0,
      by_status: [
        { status: "available", count: 0 },
        { status: "unavailable", count: 0 },
        { status: "degraded", count: 0 },
      ],
      by_location: [
        { location: "local", count: 0 },
        { location: "studio", count: 0 },
        { location: "cloud", count: 0 },
      ],
      generated_at: REFERENCE_NOW,
    });
  });

  it("treats every catalog operation as unadvertised when no provider advertises", () => {
    const stats = deriveCapabilityStats([], catalog(), REFERENCE_NOW);
    expect(stats).toMatchObject({
      total: 3,
      in_catalog: 3,
      provider_only: 0,
      advertised: 0,
      unadvertised: 3,
      schema_aligned: 0,
      schema_drifted: 0,
    });
  });

  it("partitions the catalog/provider union and counts per-advertisement status/location", () => {
    const stats = deriveCapabilityStats(
      [
        provider({
          id: "prov_a",
          location: "local",
          status: "available",
          capabilities: [
            { operation_id: "text-to-image", schema_versions: ["v1"] },
            { operation_id: "custom-op", schema_versions: ["v1"] },
          ],
        }),
        provider({
          id: "prov_b",
          location: "cloud",
          status: "degraded",
          capabilities: [
            { operation_id: "upscale", schema_versions: ["v1"] },
            { operation_id: "upscale", schema_versions: ["v4"] },
          ],
        }),
        provider({ id: "prov_c", location: "studio", status: "unavailable", capabilities: [] }),
        provider({
          id: "prov_d",
          location: "local",
          status: "available",
          capabilities: [{ operation_id: "text-to-image", schema_versions: ["v1", "v1"] }],
        }),
      ],
      catalog(),
      REFERENCE_NOW,
    );

    expect(stats).toMatchObject({
      total: 4, // 3 catalog + 1 provider-only (custom-op)
      in_catalog: 3,
      provider_only: 1,
      advertised: 3, // text-to-image, custom-op, upscale
      unadvertised: 1, // drift-op
      schema_aligned: 1, // text-to-image v1
      schema_drifted: 1, // upscale v2 not in {v1, v4}
    });
    expect(stats.by_status).toEqual([
      { status: "available", count: 3 },
      { status: "unavailable", count: 0 },
      { status: "degraded", count: 2 },
    ]);
    expect(stats.by_location).toEqual([
      { location: "local", count: 3 },
      { location: "studio", count: 0 },
      { location: "cloud", count: 2 },
    ]);
    // Every provider-to-capability advertisement is counted exactly once in
    // both zero-filled breakdowns, even when a provider has no capabilities.
    const statusTotal = (stats.by_status ?? []).reduce((sum, item) => sum + item.count, 0);
    const locationTotal = (stats.by_location ?? []).reduce((sum, item) => sum + item.count, 0);
    expect(statusTotal).toBe(5);
    expect(locationTotal).toBe(statusTotal);
  });

  it("keeps the count partitions consistent on the shipped seeds", () => {
    const stats = deriveCapabilityStats(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW);

    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.in_catalog).toBe(OPERATION_CATALOG.operations?.length ?? 0);
    expect(stats.total).toBe(stats.in_catalog + stats.provider_only);
    expect(stats.total).toBe(stats.advertised + stats.unadvertised);
    expect(stats.schema_aligned + stats.schema_drifted).toBeLessThanOrEqual(stats.in_catalog);
    const statusTotal = (stats.by_status ?? []).reduce((sum, item) => sum + item.count, 0);
    const locationTotal = (stats.by_location ?? []).reduce((sum, item) => sum + item.count, 0);
    expect(statusTotal).toBe(locationTotal);
  });
});
