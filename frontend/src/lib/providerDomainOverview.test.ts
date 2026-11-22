import { describe, expect, it } from "vitest";

import {
  DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT,
  deriveProviderDomainOverview,
  providerDomainOverviewQueryParams,
  validateProviderDomainOverviewArgs,
} from "./providerDomainOverview";
import { deriveProviderFeed } from "./providerFeed";
import { deriveProviderStats } from "./providerStats";
import type { Provider } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";

function provider(
  id: string,
  name: string,
  location: Provider["location"],
  status: Provider["status"],
  operationIds: readonly string[],
): Provider {
  return {
    id,
    name,
    location,
    status,
    capabilities: operationIds.map((operation_id) => ({ operation_id, params: {} })),
  } as unknown as Provider;
}

const PROVIDERS: readonly Provider[] = [
  provider("prov_a", "Alpha", "local", "available", ["text-to-image", "upscale"]),
  provider("prov_b", "Beta", "studio", "available", ["text-to-image", "image-to-video"]),
  provider("prov_c", "Gamma", "cloud", "degraded", ["image-to-video", "splat-train"]),
];

describe("deriveProviderDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no providers", () => {
    const overview = deriveProviderDomainOverview([], NOW);
    expect(overview.counts).toEqual({
      total_providers: 0,
      available: 0,
      degraded: 0,
      unavailable: 0,
      total_capabilities: 0,
      unique_operations: 0,
    });
    expect(overview.by_status).toEqual(
      deriveProviderStats([], NOW).by_status,
    );
    expect(overview.by_location).toEqual(
      deriveProviderStats([], NOW).by_location,
    );
    expect(overview.by_operation).toEqual([]);
    expect(overview.providers).toEqual([]);
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveProviderDomainOverview(PROVIDERS, NOW);
    const stats = deriveProviderStats(PROVIDERS, NOW);
    const feed = deriveProviderFeed(PROVIDERS, NOW, {
      limit: DEFAULT_PROVIDER_DOMAIN_OVERVIEW_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_providers: stats.total,
      available: stats.available,
      degraded: stats.degraded,
      unavailable: stats.unavailable,
      total_capabilities: stats.total_capabilities,
      unique_operations: stats.unique_operations,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_location).toEqual(stats.by_location);
    expect(overview.by_operation).toEqual(stats.by_operation);
    expect(overview.providers).toEqual(feed.items);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total_providers).toBe(3);
    expect(overview.counts.unique_operations).toBe(4);
  });

  it("bounds only the provider page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveProviderDomainOverview(PROVIDERS, NOW);
    const limited = deriveProviderDomainOverview(PROVIDERS, NOW, { limit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_location).toEqual(whole.by_location);
    expect(limited.by_operation).toEqual(whole.by_operation);
    expect(limited.providers).toEqual(whole.providers?.slice(0, 1));
  });

  it("scopes the whole snapshot to one location/status and zero-fills empty scopes", () => {
    const scoped = deriveProviderDomainOverview(PROVIDERS, NOW, {
      location: "cloud",
      status: "degraded",
    });
    const stats = deriveProviderStats(PROVIDERS, NOW, {
      location: "cloud",
      status: "degraded",
    });

    expect(scoped.counts.total_providers).toBe(1);
    expect(scoped.counts.degraded).toBe(1);
    expect(scoped.counts.available).toBe(0);
    expect(scoped.counts).toEqual({
      total_providers: stats.total,
      available: stats.available,
      degraded: stats.degraded,
      unavailable: stats.unavailable,
      total_capabilities: stats.total_capabilities,
      unique_operations: stats.unique_operations,
    });
    expect(scoped.providers).toHaveLength(1);
    expect(scoped.providers?.[0]?.provider_id).toBe("prov_c");

    const empty = deriveProviderDomainOverview(PROVIDERS, NOW, {
      location: "local",
      status: "degraded",
    });
    expect(empty.counts.total_providers).toBe(0);
    expect(empty.providers).toEqual([]);
  });
});

describe("validateProviderDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateProviderDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateProviderDomainOverviewArgs({ location: "cloud", status: "degraded", limit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelopes for invalid filters", () => {
    expect(() => validateProviderDomainOverviewArgs({ location: "moon" as never })).toThrowError();
    expect(() => validateProviderDomainOverviewArgs({ status: "busy" as never })).toThrowError();
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range limit (%s) with the shared 422 envelope",
    (limit) => {
      try {
        validateProviderDomainOverviewArgs({ limit });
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

describe("providerDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(providerDomainOverviewQueryParams()).toEqual({
      location: undefined,
      status: undefined,
      limit: undefined,
    });
  });

  it("forwards both filters and the page bound", () => {
    expect(
      providerDomainOverviewQueryParams({ location: "cloud", status: "degraded", limit: 2 }),
    ).toEqual({ location: "cloud", status: "degraded", limit: 2 });
  });
});
