import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { OperationCatalog, Provider } from "./types";
import {
  capabilityFeedQueryParams,
  deriveCapabilityFeed,
  validateCapabilityFeedArgs,
} from "./capabilityFeed";

const NOW = "2026-11-20T12:00:00Z";

const catalog: OperationCatalog = {
  version: "1.0.0",
  operations: [
    { id: "alpha", title: "Alpha", schema_version: "1.0.0" },
    { id: "bravo", title: "Bravo", schema_version: "2.0.0" },
    { id: "charlie", title: "Charlie", schema_version: "3.0.0" }, // catalog-only
  ],
};

const providers: Provider[] = [
  {
    id: "prov-z",
    name: "Zulu Runtime",
    location: "cloud",
    status: "degraded",
    capabilities: [
      { operation_id: "alpha", schema_versions: ["1.0.0"] },
      { operation_id: "bravo", schema_versions: ["1.0.0"] }, // drift vs catalog 2.0.0
      { operation_id: "delta", schema_versions: ["4.0.0"] }, // provider-only
    ],
  },
  {
    id: "prov-a",
    name: "Alpha Runtime",
    location: "local",
    status: "available",
    capabilities: [
      { operation_id: "alpha", schema_versions: ["2.0.0", "1.0.0", "1.0.0"] },
      { operation_id: "delta", schema_versions: ["4.0.0"] },
    ],
  },
];

describe("deriveCapabilityFeed", () => {
  it("unions catalog and advertised capabilities in ascending operation_id order", () => {
    const feed = deriveCapabilityFeed(providers, catalog, NOW);
    expect(feed.total).toBe(4);
    expect((feed.items ?? []).map((item) => item.operation_id)).toEqual([
      "alpha",
      "bravo",
      "charlie",
      "delta",
    ]);
    expect(feed.generated_at).toBe(NOW);
  });

  it("projects sorted/deduplicated provider ids and versions with drift flags", () => {
    const feed = deriveCapabilityFeed(providers, catalog, NOW);
    expect(feed.items?.[0]).toMatchObject({
      operation_id: "alpha",
      in_catalog: true,
      catalog_title: "Alpha",
      catalog_version: "1.0.0",
      provider_ids: ["prov-a", "prov-z"],
      provider_count: 2,
      advertised_versions: ["1.0.0", "2.0.0"],
      available: 1,
      degraded: 1,
      unavailable: 0,
      schema_match: true,
    });
    expect(feed.items?.[1]).toMatchObject({
      operation_id: "bravo",
      provider_ids: ["prov-z"],
      provider_count: 1,
      advertised_versions: ["1.0.0"],
      degraded: 1,
      schema_match: false,
    });
    expect(feed.items?.[3]).toMatchObject({
      operation_id: "delta",
      in_catalog: false,
      catalog_title: null,
      catalog_version: null,
      provider_ids: ["prov-a", "prov-z"],
      provider_count: 2,
      advertised_versions: ["4.0.0"],
      schema_match: false,
    });
  });

  it("keeps catalog-only capabilities in the feed with zero providers", () => {
    const charlie = deriveCapabilityFeed(providers, catalog, NOW).items?.[2];
    expect(charlie).toMatchObject({
      operation_id: "charlie",
      in_catalog: true,
      provider_ids: [],
      provider_count: 0,
      advertised_versions: [],
      available: 0,
      degraded: 0,
      unavailable: 0,
      schema_match: false,
    });
  });

  it("counts health per advertisement while deduplicating provider ids", () => {
    const multi: Provider[] = [
      {
        id: "prov-multi",
        name: "Multi",
        location: "studio",
        status: "unavailable",
        capabilities: [
          { operation_id: "alpha", schema_versions: ["1.0.0"] },
          { operation_id: "alpha", schema_versions: ["1.0.0"] },
        ],
      },
    ];
    const alpha = deriveCapabilityFeed(multi, catalog, NOW).items?.find(
      (item) => item.operation_id === "alpha",
    );
    expect(alpha?.provider_ids).toEqual(["prov-multi"]);
    expect(alpha?.provider_count).toBe(1);
    expect(alpha?.unavailable).toBe(2);
  });

  it("narrows provider advertisements independently by location and status", () => {
    const cloud = deriveCapabilityFeed(providers, catalog, NOW, { location: "cloud" });
    expect(cloud.total).toBe(4);
    expect(cloud.items?.find((item) => item.operation_id === "alpha")).toMatchObject({
      provider_ids: ["prov-z"],
      provider_count: 1,
      available: 0,
      degraded: 1,
    });
    // catalog capabilities survive even when no provider at the location matches
    expect(cloud.items?.find((item) => item.operation_id === "charlie")?.provider_count).toBe(0);

    const available = deriveCapabilityFeed(providers, catalog, NOW, { status: "available" });
    expect(available.items?.find((item) => item.operation_id === "bravo")?.provider_count).toBe(0);

    const studio = deriveCapabilityFeed(providers, catalog, NOW, { location: "studio" });
    // provider-only `delta` drops out once no provider advertises it
    expect(studio.total).toBe(3);
    expect((studio.items ?? []).map((item) => item.operation_id)).toEqual([
      "alpha",
      "bravo",
      "charlie",
    ]);
    expect(studio.items?.every((item) => item.provider_count === 0)).toBe(true);

    expect(
      deriveCapabilityFeed(providers, catalog, NOW, {
        location: "studio",
        status: "available",
      }).total,
    ).toBe(3);
  });

  it("bounds the page while counting the whole in-scope feed before paging", () => {
    const feed = deriveCapabilityFeed(providers, catalog, NOW, { limit: 2 });
    expect(feed.total).toBe(4);
    expect(feed.items ?? []).toHaveLength(2);
  });

  it("returns an empty feed for an empty catalog and provider set", () => {
    expect(deriveCapabilityFeed([], { version: "1" }, NOW)).toEqual({
      items: [],
      total: 0,
      generated_at: NOW,
    });
  });
});

describe("validateCapabilityFeedArgs", () => {
  it("accepts empty options and well-formed filters and limits", () => {
    expect(() => validateCapabilityFeedArgs()).not.toThrow();
    expect(() =>
      validateCapabilityFeedArgs({ location: "cloud", status: "degraded", limit: 200 }),
    ).not.toThrow();
  });

  it("rejects an invalid location or status with a 422", () => {
    expect(() => validateCapabilityFeedArgs({ location: "moon" as never })).toThrowError(ApiError);
    expect(() => validateCapabilityFeedArgs({ status: "busy" as never })).toThrowError(ApiError);
    try {
      validateCapabilityFeedArgs({ location: "moon" as never });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it.each([0, 201, -1, 1.5])("rejects an out-of-range limit (%s) with a 422", (limit) => {
    expect(() => validateCapabilityFeedArgs({ limit })).toThrowError(ApiError);
  });
});

describe("capabilityFeedQueryParams", () => {
  it("maps options to the wire query string", () => {
    expect(
      capabilityFeedQueryParams({ location: "cloud", status: "degraded", limit: 5 }),
    ).toEqual({ location: "cloud", status: "degraded", limit: 5 });
    expect(capabilityFeedQueryParams()).toEqual({
      location: undefined,
      status: undefined,
      limit: undefined,
    });
  });
});
