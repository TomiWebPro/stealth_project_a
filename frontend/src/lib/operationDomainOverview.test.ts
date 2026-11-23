import { describe, expect, it } from "vitest";

import {
  DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT,
  deriveOperationDomainOverview,
  operationDomainOverviewQueryParams,
  validateOperationDomainOverviewArgs,
} from "./operationDomainOverview";
import { deriveOperationFeed } from "./operationFeed";
import { deriveOperationStats } from "./operationStats";
import type { OperationSpec } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";

const OPERATIONS: readonly OperationSpec[] = [
  {
    id: "text-to-image",
    title: "Text to image",
    description: "Generate a concept frame.",
    schema_version: "v1",
    streaming: false,
    provider_ids: ["prov_local", "prov_cloud"],
    input: { asset_types: [] },
    output: { asset_types: ["image"] },
    settings: [
      { key: "width", label: "Width", type: "integer" },
      { key: "height", label: "Height", type: "integer" },
    ],
  },
  {
    id: "image-to-video",
    title: "Image to video",
    description: "Animate a first frame.",
    schema_version: "v1",
    streaming: true,
    provider_ids: ["prov_cloud"],
    input: { asset_types: ["image"] },
    output: { asset_types: ["video"] },
    settings: [{ key: "fps", label: "FPS", type: "integer" }],
  },
  {
    id: "flf2v",
    title: "First/last frame to video",
    schema_version: "v1",
    streaming: true,
    input: { asset_types: ["image"] },
    output: { asset_types: ["video"] },
  },
  {
    id: "lora-train",
    title: "LoRA training",
    schema_version: "v1",
    provider_ids: ["prov_local"],
    input: { asset_types: ["dataset"] },
    output: { asset_types: ["lora"] },
  },
];

describe("deriveOperationDomainOverview", () => {
  it("returns a zero-filled snapshot for an empty catalog", () => {
    const overview = deriveOperationDomainOverview([], NOW);
    expect(overview.counts).toEqual({
      total: 0,
      streaming: 0,
      with_provider: 0,
      without_provider: 0,
      total_settings: 0,
      unique_output_types: 0,
    });
    expect(overview.by_output_type).toEqual([]);
    expect(overview.by_input_type).toEqual([]);
    expect(overview.operations).toEqual([]);
    expect(overview.generated_at).toBe(NOW);
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveOperationDomainOverview(OPERATIONS, NOW);
    const stats = deriveOperationStats(OPERATIONS, NOW);
    const feed = deriveOperationFeed(OPERATIONS, NOW, {
      limit: DEFAULT_OPERATION_DOMAIN_OVERVIEW_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      streaming: stats.streaming,
      with_provider: stats.with_provider,
      without_provider: stats.without_provider,
      total_settings: stats.total_settings,
      unique_output_types: stats.unique_output_types,
    });
    expect(overview.by_output_type).toEqual(stats.by_output_type);
    expect(overview.by_input_type).toEqual(stats.by_input_type);
    expect(overview.operations).toEqual(feed.items);
    expect(overview.generated_at).toBe(NOW);
    expect(overview.counts.total).toBe(4);
    expect(overview.counts.streaming).toBe(2);
    expect(overview.counts.with_provider).toBe(3);
  });

  it("bounds only the operations page while counts and breakdowns stay whole-scope", () => {
    const whole = deriveOperationDomainOverview(OPERATIONS, NOW);
    const limited = deriveOperationDomainOverview(OPERATIONS, NOW, { limit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_output_type).toEqual(whole.by_output_type);
    expect(limited.by_input_type).toEqual(whole.by_input_type);
    expect(limited.operations).toEqual(whole.operations?.slice(0, 1));
    expect(limited.operations).toHaveLength(1);
  });

  it("narrows the whole snapshot by streaming and provider_id identically to stats/feed", () => {
    const options = { streaming: true, provider_id: "prov_cloud", limit: 10 };
    const scoped = deriveOperationDomainOverview(OPERATIONS, NOW, options);
    const stats = deriveOperationStats(OPERATIONS, NOW, options);
    const feed = deriveOperationFeed(OPERATIONS, NOW, options);

    expect(scoped.counts.total).toBe(1);
    expect(scoped.counts).toEqual({
      total: stats.total,
      streaming: stats.streaming,
      with_provider: stats.with_provider,
      without_provider: stats.without_provider,
      total_settings: stats.total_settings,
      unique_output_types: stats.unique_output_types,
    });
    expect(scoped.by_output_type).toEqual(stats.by_output_type);
    expect(scoped.operations).toEqual(feed.items);
    expect(scoped.operations?.[0]?.operation_id).toBe("image-to-video");
  });

  it("zero-fills an empty filter scope without erroring", () => {
    const empty = deriveOperationDomainOverview(OPERATIONS, NOW, {
      provider_id: "missing-provider",
    });
    expect(empty.counts.total).toBe(0);
    expect(empty.by_output_type).toEqual([]);
    expect(empty.operations).toEqual([]);
  });
});

describe("validateOperationDomainOverviewArgs", () => {
  it("accepts absent options and valid filters/page bounds", () => {
    expect(() => validateOperationDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateOperationDomainOverviewArgs({ streaming: false, provider_id: "prov_local", limit: 50 }),
    ).not.toThrow();
  });

  it("shares the canonical 422 envelopes for invalid filters", () => {
    expect(() =>
      validateOperationDomainOverviewArgs({ streaming: "yes" as never }),
    ).toThrowError();
    expect(() =>
      validateOperationDomainOverviewArgs({ provider_id: 123 as never }),
    ).toThrowError();
  });

  it.each([0, 51, -1, 1.5])(
    "rejects an out-of-range limit (%s) with the shared 422 envelope",
    (limit) => {
      try {
        validateOperationDomainOverviewArgs({ limit });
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

describe("operationDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(operationDomainOverviewQueryParams()).toEqual({
      streaming: undefined,
      provider_id: undefined,
      limit: undefined,
    });
  });

  it("forwards both filters and the page bound", () => {
    expect(
      operationDomainOverviewQueryParams({ streaming: true, provider_id: "prov-a", limit: 2 }),
    ).toEqual({ streaming: true, provider_id: "prov-a", limit: 2 });
  });
});
