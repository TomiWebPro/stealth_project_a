import { describe, expect, it } from "vitest";

import {
  DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT,
  capabilityDomainOverviewQueryParams,
  deriveCapabilityDomainOverview,
  validateCapabilityDomainOverviewArgs,
} from "./capabilityDomainOverview";
import { deriveCapabilityFeed } from "./capabilityFeed";
import { deriveCapabilityStats } from "./capabilityStats";
import type { OperationCatalog, Provider } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";

const CATALOG: OperationCatalog = {
  version: "v1",
  operations: [
    { id: "alpha", title: "Alpha", schema_version: "v1" },
    { id: "beta", title: "Beta", schema_version: "v2" },
    { id: "gamma", title: "Gamma", schema_version: "v1" },
  ],
};

const PROVIDERS: readonly Provider[] = [
  {
    id: "prov_local",
    name: "Local",
    location: "local",
    status: "available",
    capabilities: [{ operation_id: "alpha", schema_versions: ["v1"] }],
    metadata: {},
  },
  {
    id: "prov_cloud",
    name: "Cloud",
    location: "cloud",
    status: "degraded",
    capabilities: [
      { operation_id: "beta", schema_versions: ["v2"] },
      { operation_id: "custom", schema_versions: ["v9"] },
    ],
    metadata: {},
  },
];

describe("deriveCapabilityDomainOverview", () => {
  it("returns a zero-filled snapshot for an empty catalog and no providers", () => {
    const overview = deriveCapabilityDomainOverview([], { version: "v1", operations: [] }, NOW);
    expect(overview.counts).toEqual({
      total: 0,
      in_catalog: 0,
      provider_only: 0,
      advertised: 0,
      unadvertised: 0,
      schema_aligned: 0,
      schema_drifted: 0,
    });
    expect(overview.by_status).toEqual([
      { status: "available", count: 0 },
      { status: "unavailable", count: 0 },
      { status: "degraded", count: 0 },
    ]);
    expect(overview.by_location).toEqual([
      { location: "local", count: 0 },
      { location: "studio", count: 0 },
      { location: "cloud", count: 0 },
    ]);
    expect(overview.capabilities).toEqual([]);
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveCapabilityDomainOverview(PROVIDERS, CATALOG, NOW);
    const stats = deriveCapabilityStats(PROVIDERS, CATALOG, NOW);
    const feed = deriveCapabilityFeed(PROVIDERS, CATALOG, NOW, {
      limit: DEFAULT_CAPABILITY_DOMAIN_OVERVIEW_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      in_catalog: stats.in_catalog,
      provider_only: stats.provider_only,
      advertised: stats.advertised,
      unadvertised: stats.unadvertised,
      schema_aligned: stats.schema_aligned,
      schema_drifted: stats.schema_drifted,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_location).toEqual(stats.by_location);
    expect(overview.capabilities).toEqual(feed.items);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total).toBe(4);
    expect(overview.counts.schema_aligned).toBe(2);
    expect(overview.capabilities?.[0]?.operation_id).toBe("alpha");
  });

  it("bounds only the capabilities page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveCapabilityDomainOverview(PROVIDERS, CATALOG, NOW);
    const limited = deriveCapabilityDomainOverview(PROVIDERS, CATALOG, NOW, { limit: 2 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_location).toEqual(whole.by_location);
    expect(limited.capabilities).toEqual(whole.capabilities?.slice(0, 2));
    expect(limited.capabilities).toHaveLength(2);
  });

  it("narrows the whole snapshot by location and status identically to stats/feed", () => {
    const options = { location: "cloud" as const, status: "degraded" as const, limit: 10 };
    const scoped = deriveCapabilityDomainOverview(PROVIDERS, CATALOG, NOW, options);
    const stats = deriveCapabilityStats(PROVIDERS, CATALOG, NOW, options);
    const feed = deriveCapabilityFeed(PROVIDERS, CATALOG, NOW, options);

    expect(scoped.counts).toEqual({
      total: stats.total,
      in_catalog: stats.in_catalog,
      provider_only: stats.provider_only,
      advertised: stats.advertised,
      unadvertised: stats.unadvertised,
      schema_aligned: stats.schema_aligned,
      schema_drifted: stats.schema_drifted,
    });
    expect(scoped.by_status).toEqual(stats.by_status);
    expect(scoped.by_location).toEqual(stats.by_location);
    expect(scoped.capabilities).toEqual(feed.items);
    // Catalog capabilities stay counted, provider-only stays from the cloud advertisement.
    expect(scoped.counts.in_catalog).toBe(3);
    expect(scoped.counts.provider_only).toBe(1);
    expect(scoped.counts.total).toBe(4);
  });

  it("zero-fills an empty filter scope without erroring", () => {
    const empty = deriveCapabilityDomainOverview(PROVIDERS, CATALOG, NOW, {
      location: "local",
      status: "unavailable",
    });
    expect(empty.counts.provider_only).toBe(0);
    expect(empty.counts.advertised).toBe(0);
    expect(empty.capabilities?.every((item) => item.provider_count === 0)).toBe(true);
  });
});

describe("validateCapabilityDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateCapabilityDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateCapabilityDomainOverviewArgs({ location: "local", status: "available", limit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelopes for invalid filters", () => {
    expect(() => validateCapabilityDomainOverviewArgs({ location: "moon" as never })).toThrowError();
    expect(() => validateCapabilityDomainOverviewArgs({ status: "busy" as never })).toThrowError();
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range limit (%s) with the shared 422 envelope",
    (limit) => {
      try {
        validateCapabilityDomainOverviewArgs({ limit });
        throw new Error("expected validation to throw");
      } catch (error) {
        expect(error).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "limit" }],
        });
      }
    },
  );
});

describe("capabilityDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(capabilityDomainOverviewQueryParams()).toEqual({
      location: undefined,
      status: undefined,
      limit: undefined,
    });
  });

  it("forwards both filters and the page bound", () => {
    expect(
      capabilityDomainOverviewQueryParams({ location: "cloud", status: "degraded", limit: 2 }),
    ).toEqual({ location: "cloud", status: "degraded", limit: 2 });
  });
});
