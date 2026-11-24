import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { AssetVersionFeedRecord } from "./versionFeed";
import { deriveVersionOverview } from "./versionOverview";
import type { Asset, Project } from "./types";
import {
  DEFAULT_WORKSPACE_VERSION_BOARD_LIMIT,
  deriveWorkspaceVersions,
  validateWorkspaceVersionBoardArgs,
  workspaceVersionBoardQueryParams,
} from "./workspaceVersions";
import type { WorkspaceVersionBoardOptions } from "./workspaceVersions";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const CREATOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: CREATOR,
    created_at: at(600),
    updated_at: at(600),
  };
}

function asset(
  id: string,
  projectId: string,
  version: number,
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset_${id.slice(-4)}`,
    status,
    creator_id: CREATOR,
    version,
    storage: {
      key: `Publish/Projects/Default/Assets/Char/asset_${id.slice(-4)}.v${version}.png`,
      size_bytes: 1_000,
      content_type: "image/png",
    },
    created_at: at(500),
    updated_at: at(10),
  };
}

function record(
  assetId: string,
  version: number,
  minutesAgo: number,
): AssetVersionFeedRecord {
  return { asset_id: assetId, version, created_at: at(minutesAgo), created_by: CREATOR };
}

const projects = [project(P1, "Film"), project(P2, "Archive")];
const assets = [asset(A1, P1, 2), asset(A2, P1, 1), asset(A3, P2, 1)];
const versions = [
  record(A1, 1, 500),
  record(A1, 2, 120),
  record(A2, 1, 90),
  record(A3, 1, 30),
  // Orphan record: no parent asset, excluded just like `/versions/feed`.
  record(UNKNOWN_PROJECT, 1, 5),
  // Soft-deleted parent asset: excluded from every board view.
  record("0b5c1e2a-2000-4000-8000-0000000000ff", 1, 4),
];

describe("deriveWorkspaceVersions", () => {
  it("pages versions newest-first with a whole-scope total and ascending by_version buckets", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW);
    expect(result.total).toBe(4);
    expect((result.versions ?? []).map((row) => [row.asset_id, row.version])).toEqual([
      [A3, 1],
      [A2, 1],
      [A1, 2],
      [A1, 1],
    ]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_version).toEqual([
      { version: 1, count: 3 },
      { version: 2, count: 1 },
    ]);
  });

  it("breaks equal timestamp ties by descending asset id then version", () => {
    const sameTime = at(30);
    const result = deriveWorkspaceVersions(
      [
        record(A1, 1, 30),
        record(A1, 2, 30),
        { ...record(A2, 1, 30), created_at: sameTime },
      ],
      assets,
      projects,
      NOW,
    );
    expect((result.versions ?? []).map((row) => [row.asset_id, row.version])).toEqual([
      [A2, 1],
      [A1, 2],
      [A1, 1],
    ]);
  });

  it("scopes to a project with a whole-scope total for that project only", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW, { projectId: P1 });
    expect(result.total).toBe(3);
    expect((result.versions ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(result.versions?.[0]?.project_name).toBe("Film");
    expect(result.by_version).toEqual([
      { version: 1, count: 2 },
      { version: 2, count: 1 },
    ]);
  });

  it("excludes orphan and soft-deleted-asset versions", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW, { limit: 100 });
    expect(result.total).toBe(4);
    expect((result.versions ?? []).some((row) => row.asset_id === UNKNOWN_PROJECT)).toBe(false);
    expect((result.versions ?? []).some((row) => row.asset_id.endsWith("ff"))).toBe(false);
  });

  it("composes each row from the canonical single-version overview derivation", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW);
    const row = (result.versions ?? []).find(
      (item) => item.asset_id === A1 && item.version === 2,
    )!;
    const overview = deriveVersionOverview(
      A1,
      2,
      { assets, projects, assetVersions: versions, now: NOW },
      { recentLimit: 0 },
    );
    expect(row).toEqual({
      asset_id: overview.asset_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      asset_name: overview.asset_name,
      asset_type: overview.asset_type,
      version: overview.version,
      created_by: overview.created_by,
      created_at: overview.created_at,
      is_latest: overview.is_latest,
      counts: overview.counts,
    });
    expect(row.is_latest).toBe(true);
    expect(row.counts).toEqual({ asset_versions: 2, revisions: 1 });
  });

  it("falls back to a stable project name for an asset whose project is missing", () => {
    const orphanProjectAsset = asset(A2, UNKNOWN_PROJECT, 1);
    const result = deriveWorkspaceVersions(
      [record(A2, 1, 30)],
      [orphanProjectAsset],
      projects,
      NOW,
    );
    expect(result.versions?.[0]?.project_name).toBe("Unknown project");
  });

  it("bounds only the page: total and by_version stay whole-scope", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW, { limit: 2 });
    expect((result.versions ?? []).map((row) => [row.asset_id, row.version])).toEqual([
      [A3, 1],
      [A2, 1],
    ]);
    expect(result.total).toBe(4);
    expect((result.by_version ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(4);
  });

  it("returns an empty board with no buckets for an empty store", () => {
    const result = deriveWorkspaceVersions([], [], [], NOW);
    expect(result.versions).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.by_version).toEqual([]);
    expect(result.generated_at).toBe(NOW);
  });

  it("returns an empty board for an empty filtered scope", () => {
    const result = deriveWorkspaceVersions(versions, assets, projects, NOW, {
      projectId: P2,
      limit: 1,
    });
    expect(result.total).toBe(1);
    expect(result.versions).toHaveLength(1);
    const empty = deriveWorkspaceVersions(versions, assets, projects, NOW, {
      projectId: "0b5c1e2a-1000-4000-8000-0000000000ff",
    });
    expect(empty.versions).toEqual([]);
    expect(empty.total).toBe(0);
    expect(empty.by_version).toEqual([]);
  });
});

describe("validateWorkspaceVersionBoardArgs", () => {
  it("accepts omitted, valid and fully specified options", () => {
    expect(() => validateWorkspaceVersionBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceVersionBoardArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateWorkspaceVersionBoardArgs({ projectId: P1, limit: 100 })).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceVersionBoardArgs(options as WorkspaceVersionBoardOptions);
      throw new Error("expected a validation error");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field }],
      });
    }
  });
});

describe("workspaceVersionBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceVersionBoardQueryParams()).toEqual({
      project_id: undefined,
      limit: undefined,
    });
    expect(workspaceVersionBoardQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_VERSION_BOARD_LIMIT).toBe(20);
  });
});
