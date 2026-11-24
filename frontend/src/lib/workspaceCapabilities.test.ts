import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { PROVIDER_LOCATIONS, PROVIDER_STATUSES } from "./providerStats";
import type { OperationCatalog, Provider, ProviderLocation, ProviderStatus } from "./types";
import {
  DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT,
  deriveWorkspaceCapabilities,
  validateWorkspaceCapabilityBoardArgs,
  workspaceCapabilityBoardQueryParams,
} from "./workspaceCapabilities";
import type { WorkspaceCapabilityBoardOptions } from "./workspaceCapabilities";

const NOW = "2026-11-20T12:00:00.000Z";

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

const ALPHA = provider("prov_alpha", "Alpha Render", "cloud", "degraded", [
  { operation_id: "image-to-video", schema_versions: ["v1"] },
]);
const BETA = provider("prov_beta", "Beta Studio", "studio", "available", [
  { operation_id: "upscale", schema_versions: ["v2", "v1"] },
  { operation_id: "text-to-image", schema_versions: ["v1"] },
]);
const GAMMA = provider("prov_gamma", "Gamma Local", "local", "available", [
  { operation_id: "text-to-image", schema_versions: ["v1"] },
]);
const DELTA = provider("prov_delta", "Delta Cloud", "cloud", "unavailable", [
  { operation_id: "custom-op", schema_versions: ["v1"] },
]);
const seeds = { providers: [ALPHA, BETA, GAMMA, DELTA], catalog, now: NOW };

const zeroStatuses = PROVIDER_STATUSES.map((status) => ({ status, count: 0 }));
const zeroLocations = PROVIDER_LOCATIONS.map((location) => ({ location, count: 0 }));

describe("deriveWorkspaceCapabilities", () => {
  it("pages capabilities by ascending operation_id with a whole-scope total and zero-filled breakdowns", () => {
    const board = deriveWorkspaceCapabilities(seeds);
    expect(board.total).toBe(4);
    expect(board.generated_at).toBe(NOW);
    expect((board.capabilities ?? []).map((row) => row.operation_id)).toEqual([
      "custom-op",
      "image-to-video",
      "text-to-image",
      "upscale",
    ]);
    expect(board.by_status).toEqual([
      { status: "available", count: 3 },
      { status: "unavailable", count: 1 },
      { status: "degraded", count: 1 },
    ]);
    expect(board.by_location).toEqual([
      { location: "local", count: 1 },
      { location: "studio", count: 2 },
      { location: "cloud", count: 2 },
    ]);
  });

  it("reuses the canonical single-capability overview for every row (identity/providers/counts cannot drift)", () => {
    const board = deriveWorkspaceCapabilities(seeds);
    expect(board.capabilities?.[2]).toMatchObject({
      operation_id: "text-to-image",
      in_catalog: true,
      catalog_title: "Text to image",
      catalog_version: "v1",
      provider_ids: ["prov_beta", "prov_gamma"],
      counts: {
        total_providers: 2,
        available: 2,
        degraded: 0,
        unavailable: 0,
        locations: 2,
        schema_versions: 1,
      },
    });
    expect(board.capabilities?.[0]).toMatchObject({
      operation_id: "custom-op",
      in_catalog: false,
      catalog_title: null,
      catalog_version: null,
      provider_ids: ["prov_delta"],
      counts: { total_providers: 1, unavailable: 1, locations: 1, schema_versions: 1 },
    });
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const board = deriveWorkspaceCapabilities(seeds, { limit: 2 });
    expect((board.capabilities ?? []).map((row) => row.operation_id)).toEqual([
      "custom-op",
      "image-to-video",
    ]);
    expect(board.total).toBe(4);
    expect(board.by_status?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
    expect(board.by_location?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("filters only the breakdowns by location; rows, provider ids and total stay unfiltered", () => {
    const board = deriveWorkspaceCapabilities(seeds, { location: "cloud" });
    expect(board.total).toBe(4);
    expect(board.capabilities?.map((row) => row.operation_id)).toEqual([
      "custom-op",
      "image-to-video",
      "text-to-image",
      "upscale",
    ]);
    expect(board.capabilities?.[2]?.provider_ids).toEqual(["prov_beta", "prov_gamma"]);
    expect(board.by_location).toEqual(
      zeroLocations.map((bucket) =>
        bucket.location === "cloud" ? { location: "cloud", count: 2 } : bucket,
      ),
    );
    expect(board.by_status).toEqual([
      { status: "available", count: 0 },
      { status: "unavailable", count: 1 },
      { status: "degraded", count: 1 },
    ]);
  });

  it("filters only the breakdowns by status", () => {
    const board = deriveWorkspaceCapabilities(seeds, { status: "available" });
    expect(board.total).toBe(4);
    expect(board.by_status).toEqual(
      zeroStatuses.map((bucket) =>
        bucket.status === "available" ? { status: "available", count: 3 } : bucket,
      ),
    );
    expect(board.by_location).toEqual([
      { location: "local", count: 1 },
      { location: "studio", count: 2 },
      { location: "cloud", count: 0 },
    ]);
  });

  it("combines filters, page bound and breakdowns together", () => {
    const board = deriveWorkspaceCapabilities(seeds, {
      location: "cloud",
      status: "degraded",
      limit: 1,
    });
    expect(board.capabilities?.map((row) => row.operation_id)).toEqual(["custom-op"]);
    expect(board.total).toBe(4);
    expect(board.by_status).toEqual([
      { status: "available", count: 0 },
      { status: "unavailable", count: 0 },
      { status: "degraded", count: 1 },
    ]);
    expect(board.by_location).toEqual([
      { location: "local", count: 0 },
      { location: "studio", count: 0 },
      { location: "cloud", count: 1 },
    ]);
  });

  it("returns a zero-filled empty board for an empty scope (never an error)", () => {
    const board = deriveWorkspaceCapabilities({ providers: [], catalog: { version: "v1" }, now: NOW });
    expect(board.capabilities).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_status).toEqual(zeroStatuses);
    expect(board.by_location).toEqual(zeroLocations);
    expect(board.generated_at).toBe(NOW);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_CAPABILITY_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceCapabilityBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceCapabilityBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceCapabilityBoardArgs({ location: "cloud", status: "degraded", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { location: "not-a-location" as "cloud" },
    { status: "not-a-status" as "available" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceCapabilityBoardArgs(bad)).toThrowError(ApiError);
    try {
      validateWorkspaceCapabilityBoardArgs(bad);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceCapabilityBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceCapabilityBoardQueryParams()).toEqual({
      location: undefined,
      status: undefined,
      limit: undefined,
    });
    const options: WorkspaceCapabilityBoardOptions = {
      location: "cloud",
      status: "degraded",
      limit: 5,
    };
    expect(workspaceCapabilityBoardQueryParams(options)).toEqual({
      location: "cloud",
      status: "degraded",
      limit: 5,
    });
  });
});
