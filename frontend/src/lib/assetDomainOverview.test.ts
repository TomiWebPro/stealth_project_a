import { describe, expect, it } from "vitest";

import type { Asset, Project } from "./types";
import { ASSET_STATUSES, ASSET_TYPES, deriveAssetStats } from "./assetStats";
import { deriveAssetFeed } from "./assetFeed";
import {
  DEFAULT_OVERVIEW_RECENT_LIMIT,
  assetDomainOverviewQueryParams,
  deriveAssetDomainOverview,
  validateAssetDomainOverviewArgs,
} from "./assetDomainOverview";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(id: string, overrides: Partial<Asset> = {}): Asset {
  return {
    id,
    project_id: P1,
    type: "image",
    name: `asset-${id}`,
    status: "ready",
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    version: 1,
    storage: { key: `Output/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const ASSETS: readonly Asset[] = [
  asset("a1", { created_at: "2026-03-18T08:00:00.000Z" }),
  asset("a2", {
    type: "video",
    status: "ready",
    version: 3,
    storage: { key: "Output/a2", size_bytes: 250, content_type: "video/mp4" },
    created_at: "2026-03-19T08:00:00.000Z",
  }),
  asset("a3", {
    project_id: P2,
    type: "lora",
    status: "ready",
    created_at: "2026-03-20T08:00:00.000Z",
  }),
  asset("a4", { status: "deleted", created_at: "2026-03-21T08:00:00.000Z" }),
];

describe("deriveAssetDomainOverview", () => {
  it("returns a zero-filled snapshot when no assets are in scope", () => {
    expect(deriveAssetDomainOverview([], PROJECTS, NOW)).toEqual({
      counts: { total: 0, total_size_bytes: 0, total_versions: 0 },
      by_type: ASSET_TYPES.map((type) => ({ type, count: 0 })),
      by_status: ASSET_STATUSES.map((status) => ({ status, count: 0 })),
      recent_assets: [],
      newest_asset_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveAssetDomainOverview(ASSETS, PROJECTS, NOW);
    const stats = deriveAssetStats(ASSETS, NOW);
    const feed = deriveAssetFeed(ASSETS, PROJECTS, NOW, {
      limit: DEFAULT_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total: stats.total,
      total_size_bytes: stats.total_size_bytes,
      total_versions: stats.total_versions,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.recent_assets).toEqual(feed.items);
    expect(overview.newest_asset_at).toBe(stats.newest_asset_at);
    expect(overview.generated_at).toBe(NOW);
    // Soft-deleted assets are excluded; newest-first with the (created_at, asset_id) tie-break.
    expect(overview.recent_assets?.map((item) => item.asset_id)).toEqual(["a3", "a2", "a1"]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveAssetDomainOverview(ASSETS, PROJECTS, NOW);
    const limited = deriveAssetDomainOverview(ASSETS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.newest_asset_at).toBe(whole.newest_asset_at);
    expect(limited.recent_assets).toEqual(whole.recent_assets?.slice(0, 1));
  });

  it("scopes counts, breakdowns, recency and recent assets to one project", () => {
    const overview = deriveAssetDomainOverview(ASSETS, PROJECTS, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({ total: 1, total_size_bytes: 100, total_versions: 1 });
    expect(overview.recent_assets?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.newest_asset_at).toBe("2026-03-20T08:00:00.000Z");

    // A well-formed but unseeded project is handled by the fetch layer as a 404;
    // the derivation itself yields a zero-filled snapshot.
    const empty = deriveAssetDomainOverview(ASSETS, PROJECTS, NOW, { projectId: P3 });
    expect(empty.counts).toEqual({ total: 0, total_size_bytes: 0, total_versions: 0 });
    expect(empty.recent_assets).toEqual([]);
    expect(empty.newest_asset_at).toBeNull();
  });
});

describe("validateAssetDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateAssetDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateAssetDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateAssetDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateAssetDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("assetDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(assetDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(assetDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});
