import { describe, expect, it } from "vitest";

import { deriveVersionFeed } from "./versionFeed";
import { deriveVersionStats } from "./versionStats";
import {
  DEFAULT_VERSION_OVERVIEW_RECENT_LIMIT,
  deriveVersionDomainOverview,
  validateVersionDomainOverviewArgs,
  versionDomainOverviewQueryParams,
} from "./versionDomainOverview";
import type { AssetVersionFeedRecord } from "./versionFeed";
import type { Asset, AssetStatus, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const A4 = "0b5c1e2a-2000-4000-8000-000000000004";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: CREATOR, created_at: NOW, updated_at: NOW },
];

function asset(id: string, projectId: string, status: AssetStatus = "ready"): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id}`,
    status,
    creator_id: CREATOR,
    version: 1,
    tags: [],
    storage: { key: `assets/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: "2026-03-18T08:00:00.000Z",
    updated_at: "2026-03-18T08:00:00.000Z",
  };
}

function version(
  assetId: string,
  number: number,
  createdAt: string,
): AssetVersionFeedRecord {
  return { asset_id: assetId, version: number, created_at: createdAt, created_by: CREATOR };
}

const ASSETS: readonly Asset[] = [asset(A1, P1), asset(A2, P2), asset(A3, P2)];

const VERSIONS: readonly AssetVersionFeedRecord[] = [
  version(A1, 1, "2026-03-18T08:00:00.000Z"),
  version(A2, 1, "2026-03-18T07:00:00.000Z"),
  version(A2, 2, "2026-03-18T09:00:00.000Z"),
  version(A3, 1, "2026-03-18T06:00:00.000Z"),
];

describe("deriveVersionDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no versions", () => {
    expect(deriveVersionDomainOverview([], ASSETS, PROJECTS, NOW)).toEqual({
      counts: { total_versions: 0, total_assets: 0, revisions: 0 },
      by_version: [],
      by_project: [],
      recent_versions: [],
      newest_version_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveVersionDomainOverview(VERSIONS, ASSETS, PROJECTS, NOW);
    const stats = deriveVersionStats(VERSIONS, ASSETS, NOW);
    const feed = deriveVersionFeed(VERSIONS, ASSETS, PROJECTS, NOW, {
      limit: DEFAULT_VERSION_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_versions: stats.total_versions,
      total_assets: stats.total_assets,
      revisions: stats.revisions,
    });
    expect(overview.counts).toEqual({ total_versions: 4, total_assets: 3, revisions: 1 });
    expect(overview.by_version).toEqual(stats.by_version);
    expect(overview.by_version).toEqual([
      { version: 1, count: 3 },
      { version: 2, count: 1 },
    ]);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_versions).toEqual(feed.items);
    expect(overview.newest_version_at).toBe(stats.newest_version_at);
    expect(overview.newest_version_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, asset_id, version) tie-break.
    expect(overview.recent_versions?.map((item) => [item.asset_id, item.version])).toEqual([
      [A2, 2],
      [A1, 1],
      [A2, 1],
      [A3, 1],
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveVersionDomainOverview(VERSIONS, ASSETS, PROJECTS, NOW);
    const limited = deriveVersionDomainOverview(VERSIONS, ASSETS, PROJECTS, NOW, {
      recentLimit: 1,
    });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_version).toEqual(whole.by_version);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_version_at).toBe(whole.newest_version_at);
    expect(limited.recent_versions).toEqual(whole.recent_versions?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent versions to one project", () => {
    const overview = deriveVersionDomainOverview(VERSIONS, ASSETS, PROJECTS, NOW, {
      projectId: P2,
    });

    expect(overview.counts).toEqual({ total_versions: 3, total_assets: 2, revisions: 1 });
    expect(overview.recent_versions?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.recent_versions?.map((item) => [item.asset_id, item.version])).toEqual([
      [A2, 2],
      [A2, 1],
      [A3, 1],
    ]);
    expect(overview.newest_version_at).toBe("2026-03-18T09:00:00.000Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveVersionDomainOverview(VERSIONS, ASSETS, PROJECTS, NOW, {
      projectId: UNKNOWN,
    });
    expect(empty.counts).toEqual({ total_versions: 0, total_assets: 0, revisions: 0 });
    expect(empty.by_version).toEqual([]);
    expect(empty.by_project).toEqual([]);
    expect(empty.recent_versions).toEqual([]);
    expect(empty.newest_version_at).toBeNull();
  });

  it("excludes versions of soft-deleted and unknown assets from every field", () => {
    const withOrphans = [
      ...VERSIONS,
      version(A4, 3, "2026-03-18T10:00:00.000Z"), // soft-deleted asset
      version("0b5c1e2a-2000-4000-8000-0000000000ff", 9, "2026-03-18T11:00:00.000Z"),
    ];
    const deletedAssets = ASSETS.map((candidate) =>
      candidate.id === A3 ? asset(A3, P2, "deleted") : candidate,
    );
    const overview = deriveVersionDomainOverview(withOrphans, deletedAssets, PROJECTS, NOW);

    expect(overview.counts).toEqual({ total_versions: 3, total_assets: 2, revisions: 1 });
    expect(overview.newest_version_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.recent_versions).toHaveLength(3);
  });
});

describe("validateVersionDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateVersionDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateVersionDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateVersionDomainOverviewArgs({ projectId: "not-a-uuid" });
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
    expect(() => validateVersionDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("versionDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(versionDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(versionDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});
