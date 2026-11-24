import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type { OperationCatalog, Provider, ProviderLocation, ProviderStatus } from "./types";
import {
  DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT,
  deriveWorkspaceProviders,
  validateWorkspaceProvidersBoardArgs,
  workspaceProvidersBoardQueryParams,
} from "./workspaceProviders";
import type { WorkspaceProvidersBoardOptions } from "./workspaceProviders";

const NOW = "2026-11-19T12:00:00.000Z";

function provider(
  id: string,
  name: string,
  location: ProviderLocation,
  status: ProviderStatus,
  capabilities: Provider["capabilities"] = [],
): Provider {
  return { id, name, location, status, capabilities, metadata: {} };
}

const catalog: OperationCatalog = {
  version: "v1",
  operations: [
    { id: "text-to-image", title: "Text to image", schema_version: "v1" },
    { id: "upscale", title: "Upscale", schema_version: "v2" },
    { id: "image-to-video", title: "Image to video", schema_version: "v1" },
  ],
};

const ALPHA = provider("prov_cloud", "Alpha Render", "cloud", "degraded", [
  { operation_id: "image-to-video", schema_versions: ["v1"] },
]);
const BETA = provider("prov_studio", "Beta Studio", "studio", "available", [
  { operation_id: "upscale", schema_versions: ["v2", "v1"] },
  { operation_id: "text-to-image", schema_versions: ["v1"] },
]);
const GAMMA = provider("prov_local", "Gamma Local", "local", "available");
const seeds = { providers: [ALPHA, BETA, GAMMA], catalog, now: NOW };

const zeroStatuses = PROVIDER_STATUSES.map((status) => ({ status, count: 0 }));
const zeroLocations = PROVIDER_LOCATIONS.map((location) => ({ location, count: 0 }));

describe("deriveWorkspaceProviders", () => {
  it("pages providers by ascending (name, provider_id) with a whole-scope total and zero-filled breakdowns", () => {
    const board = deriveWorkspaceProviders(seeds);
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(NOW);
    expect((board.providers ?? []).map((row) => row.provider_id)).toEqual([
      "prov_cloud",
      "prov_studio",
      "prov_local",
    ]);
    expect(board.by_status).toEqual([
      { status: "available", count: 2 },
      { status: "unavailable", count: 0 },
      { status: "degraded", count: 1 },
    ]);
    expect(board.by_location).toEqual([
      { location: "local", count: 1 },
      { location: "studio", count: 1 },
      { location: "cloud", count: 1 },
    ]);
  });

  it("reuses the canonical single-provider overview for every row (identity/operations/counts cannot drift)", () => {
    const board = deriveWorkspaceProviders(seeds);
    expect(board.providers?.[1]).toMatchObject({
      provider_id: "prov_studio",
      name: "Beta Studio",
      location: "studio",
      status: "available",
      operation_ids: ["text-to-image", "upscale"],
      counts: {
        capabilities: 2,
        advertised_operations: 2,
        catalog_operations: 2,
        schema_versions: 2,
      },
    });
    expect(board.providers?.[2]).toMatchObject({
      provider_id: "prov_local",
      operation_ids: [],
      counts: {
        capabilities: 0,
        advertised_operations: 0,
        catalog_operations: 0,
        schema_versions: 0,
      },
    });
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const board = deriveWorkspaceProviders(seeds, { limit: 2 });
    expect((board.providers ?? []).map((row) => row.provider_id)).toEqual([
      "prov_cloud",
      "prov_studio",
    ]);
    expect(board.total).toBe(3);
    expect(board.by_status?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3);
    expect(board.by_location?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3);
  });

  it("filters by canonical runtime location with zero-filled buckets for the others", () => {
    const board = deriveWorkspaceProviders(seeds, { location: "studio" });
    expect((board.providers ?? []).map((row) => row.provider_id)).toEqual(["prov_studio"]);
    expect(board.total).toBe(1);
    expect(board.by_location).toEqual(
      zeroLocations.map((bucket) =>
        bucket.location === "studio" ? { location: "studio", count: 1 } : bucket,
      ),
    );
  });

  it("filters by canonical health status", () => {
    const board = deriveWorkspaceProviders(seeds, { status: "available" });
    expect((board.providers ?? []).map((row) => row.provider_id)).toEqual([
      "prov_studio",
      "prov_local",
    ]);
    expect(board.total).toBe(2);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) =>
        bucket.status === "available" ? { status: "available", count: 2 } : bucket,
      ),
    );
  });

  it("combines location, status and limit filters", () => {
    const board = deriveWorkspaceProviders(seeds, { location: "studio", status: "available", limit: 1 });
    expect((board.providers ?? []).map((row) => row.provider_id)).toEqual(["prov_studio"]);
    expect(board.total).toBe(1);
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceProviders({ providers: [], catalog, now: NOW });
    expect(board.providers).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_status).toEqual(zeroStatuses);
    expect(board.by_location).toEqual(zeroLocations);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_PROVIDERS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceProvidersBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceProvidersBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceProvidersBoardArgs({ location: "cloud", status: "degraded", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { location: "not-a-location" as "cloud" },
    { status: "not-a-status" as "available" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceProvidersBoardArgs(bad)).toThrowError(ApiError);
    try {
      validateWorkspaceProvidersBoardArgs(bad);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceProvidersBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceProvidersBoardQueryParams()).toEqual({
      location: undefined,
      status: undefined,
      limit: undefined,
    });
    const options: WorkspaceProvidersBoardOptions = { location: "cloud", status: "degraded", limit: 5 };
    expect(workspaceProvidersBoardQueryParams(options)).toEqual({
      location: "cloud",
      status: "degraded",
      limit: 5,
    });
  });
});
