import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveOperationFeed } from "./operationFeed";
import { deriveOperationOverview } from "./operationOverview";
import { deriveOperationStats } from "./operationStats";
import type { OperationCatalog, Provider } from "./types";
import {
  DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT,
  deriveWorkspaceOperations,
  validateWorkspaceOperationsBoardArgs,
  workspaceOperationsBoardQueryParams,
} from "./workspaceOperations";
import type { WorkspaceOperationsBoardOptions } from "./workspaceOperations";

const NOW = "2026-11-19T12:00:00.000Z";

const catalog: OperationCatalog = {
  version: "v1",
  operations: [
    {
      id: "image-to-video",
      title: "Image to video",
      description: "Animate a still frame.",
      schema_version: "v1",
      input: { asset_types: ["image"] },
      output: { asset_types: ["video"] },
      settings: [{ key: "steps", label: "Steps", type: "integer" }],
      streaming: true,
      provider_ids: ["prov_cloud", "prov_local"],
    },
    {
      id: "text-to-image",
      title: "Text to image",
      schema_version: "v2",
      input: { asset_types: [] },
      output: { asset_types: ["image"] },
      streaming: false,
      provider_ids: ["prov_studio"],
    },
    {
      id: "upscale",
      title: "Upscale",
      schema_version: "v2",
      input: { asset_types: ["image"] },
      output: { asset_types: ["image"] },
      streaming: false,
      provider_ids: [],
    },
  ],
};

function provider(
  id: string,
  name: string,
  location: Provider["location"],
  status: Provider["status"],
  capabilities: Provider["capabilities"] = [],
): Provider {
  return { id, name, location, status, capabilities, metadata: {} };
}

const providers: Provider[] = [
  provider("prov_cloud", "Alpha Render", "cloud", "available", [
    { operation_id: "image-to-video", schema_versions: ["v1"] },
  ]),
  provider("prov_studio", "Beta Studio", "studio", "degraded", [
    { operation_id: "text-to-image", schema_versions: ["v1", "v2"] },
  ]),
  provider("prov_local", "Gamma Local", "local", "available", [
    { operation_id: "image-to-video", schema_versions: ["v2"] },
  ]),
];

const seeds = { catalog, providers, now: NOW };

describe("deriveWorkspaceOperations", () => {
  it("pages operations ascending by (title, operation_id) with a whole-scope total", () => {
    const board = deriveWorkspaceOperations(seeds);
    expect(board.total).toBe(3);
    expect(board.generated_at).toBe(NOW);
    expect((board.operations ?? []).map((row) => row.operation_id)).toEqual([
      "image-to-video",
      "text-to-image",
      "upscale",
    ]);
  });

  it("reuses the canonical single-operation overview for every row (identity/shape/bindings/counts cannot drift)", () => {
    const board = deriveWorkspaceOperations(seeds);
    const expected = deriveOperationOverview("image-to-video", providers, catalog, NOW);
    expect(board.operations?.[0]).toEqual({
      operation_id: expected.operation_id,
      title: expected.title,
      description: expected.description,
      schema_version: expected.schema_version,
      input_types: expected.input_types,
      output_types: expected.output_types,
      setting_keys: expected.setting_keys,
      streaming: expected.streaming,
      provider_ids: expected.provider_ids,
      provider_bindings: expected.provider_bindings,
      counts: expected.counts,
    });
    expect(board.operations?.[0]).not.toHaveProperty("generated_at");
    expect(board.operations?.[2]?.provider_bindings).toEqual([]);
  });

  it("reuses the canonical operation-stats asset-type breakdowns unmodified", () => {
    const board = deriveWorkspaceOperations(seeds);
    const stats = deriveOperationStats(catalog.operations ?? [], NOW);
    expect(board.by_output_type).toEqual(stats.by_output_type);
    expect(board.by_input_type).toEqual(stats.by_input_type);
  });

  it("bounds only the page: total and breakdowns describe the whole scope", () => {
    const board = deriveWorkspaceOperations(seeds, { limit: 1 });
    expect((board.operations ?? []).map((row) => row.operation_id)).toEqual(["image-to-video"]);
    expect(board.total).toBe(3);
    expect(board.by_output_type).toEqual(
      deriveOperationStats(catalog.operations ?? [], NOW).by_output_type,
    );
  });

  it("narrows rows, total and breakdowns together for a streaming filter", () => {
    const board = deriveWorkspaceOperations(seeds, { streaming: true });
    expect((board.operations ?? []).map((row) => row.operation_id)).toEqual(["image-to-video"]);
    expect(board.total).toBe(1);
    expect(board.by_output_type).toEqual(
      deriveOperationStats(catalog.operations ?? [], NOW, { streaming: true }).by_output_type,
    );
    expect(board.by_input_type).toEqual(
      deriveOperationStats(catalog.operations ?? [], NOW, { streaming: true }).by_input_type,
    );
  });

  it("narrows rows, total and breakdowns together for a provider filter", () => {
    const board = deriveWorkspaceOperations(seeds, { providerId: "prov_studio" });
    expect((board.operations ?? []).map((row) => row.operation_id)).toEqual(["text-to-image"]);
    expect(board.total).toBe(1);
    expect(board.by_output_type).toEqual(
      deriveOperationStats(catalog.operations ?? [], NOW, { provider_id: "prov_studio" }).by_output_type,
    );
  });

  it("returns an empty board for a scope with no matching operations (never an error)", () => {
    const board = deriveWorkspaceOperations(seeds, { providerId: "missing" });
    expect(board.operations).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_output_type).toEqual([]);
    expect(board.by_input_type).toEqual([]);
    expect(board.generated_at).toBe(NOW);
    expect(deriveOperationFeed(catalog.operations ?? [], NOW, { provider_id: "missing" }).total).toBe(0);
  });

  it("returns an empty board for an empty catalog", () => {
    const board = deriveWorkspaceOperations({ catalog: { version: "v1" }, providers: [], now: NOW });
    expect(board.operations).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_output_type).toEqual([]);
    expect(board.by_input_type).toEqual([]);
  });

  it("combines both filters with a page bound", () => {
    const board = deriveWorkspaceOperations(seeds, { streaming: true, providerId: "prov_cloud", limit: 1 });
    expect((board.operations ?? []).map((row) => row.operation_id)).toEqual(["image-to-video"]);
    expect(board.total).toBe(1);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_OPERATIONS_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceOperationsBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceOperationsBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceOperationsBoardArgs({ streaming: false, providerId: "prov_cloud", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { streaming: "yes" },
    { providerId: 7 },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceOperationsBoardArgs(bad as WorkspaceOperationsBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceOperationsBoardArgs(bad as WorkspaceOperationsBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceOperationsBoardQueryParams", () => {
  it("maps only the supplied filters into query-string values", () => {
    expect(workspaceOperationsBoardQueryParams()).toEqual({
      streaming: undefined,
      provider_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceOperationsBoardQueryParams({ streaming: false, providerId: "prov_cloud", limit: 5 }),
    ).toEqual({ streaming: false, provider_id: "prov_cloud", limit: 5 });
  });
});
