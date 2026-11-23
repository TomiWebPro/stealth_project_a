import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveAssetOverview } from "./assetOverview";
import type { AssetRelationshipRecord } from "./lineageStats";
import type { AssetVersionFeedRecord } from "./versionFeed";
import type { Asset, Comment, Project } from "./types";
import {
  DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT,
  deriveWorkspaceAssetBoard,
  validateWorkspaceAssetBoardArgs,
  workspaceAssetBoardQueryParams,
} from "./workspaceAssets";
import type { WorkspaceAssetBoardSeeds } from "./workspaceAssets";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const A1 = "1b5c1e2a-2000-4000-8000-000000000001";
const A2 = "1b5c1e2a-2000-4000-8000-000000000002";
const A3 = "1b5c1e2a-2000-4000-8000-000000000003";
const A4 = "1b5c1e2a-2000-4000-8000-000000000004";
const A5 = "1b5c1e2a-2000-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(60),
    updated_at: at(60),
  };
}

function asset(
  id: string,
  projectId: string,
  type: Asset["type"],
  minutesAgo: number,
  overrides: Partial<Asset> = {},
): Asset {
  return {
    id,
    project_id: projectId,
    name: `Asset ${id.slice(-1)}`,
    type,
    creator_id: "creator",
    storage: { key: `Output/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: at(minutesAgo),
    updated_at: at(minutesAgo),
    ...overrides,
  };
}

function version(assetId: string, versionNumber: number): AssetVersionFeedRecord {
  return { asset_id: assetId, version: versionNumber, created_at: at(3), created_by: "creator" };
}

function relationship(
  id: string,
  fromAssetId: string,
  toAssetId: string,
): AssetRelationshipRecord {
  return { id, from_asset_id: fromAssetId, to_asset_id: toAssetId, type: "derived_from", created_at: at(2) };
}

function seeds(overrides: Partial<WorkspaceAssetBoardSeeds> = {}): WorkspaceAssetBoardSeeds {
  return {
    projects: [project(P1, "Film"), project(P2, "Archive")],
    assets: [
      // published, tagged, two versions and two comments -> exercises the
      // canonical asset-overview counts reused per board row.
      asset(A1, P1, "image", 30, {
        version: 2,
        tags: ["character"],
        metadata: {
          publish_receipt: { version: 1, size_bytes: 120, published_at: at(4) },
        },
      }),
      asset(A2, P1, "dataset", 20),
      asset(A3, P2, "lora", 10, { status: "processing" }),
      // soft-deleted: excluded from rows and breakdowns.
      asset(A4, P1, "image", 5, { status: "deleted" }),
      // project not in the project store -> joined "Unknown project" fallback.
      asset(A5, UNKNOWN_PROJECT, "scene", 1),
    ],
    assetVersions: [version(A1, 1), version(A1, 2), version(A2, 1)],
    relationships: [relationship("r1", A1, A2)],
    comments: [
      { id: "c1", project_id: P1, asset_id: A1, author_id: "user", body: "one", created_at: at(2) },
      { id: "c2", project_id: P1, asset_id: A1, author_id: "user", body: "two", created_at: at(1) },
    ] as Comment[],
    now: NOW,
    ...overrides,
  };
}

const boardSeeds = seeds();
const a1Overview = deriveAssetOverview(
  A1,
  {
    projects: boardSeeds.projects,
    assets: boardSeeds.assets,
    assetVersions: boardSeeds.assetVersions,
    relationships: boardSeeds.relationships,
    comments: boardSeeds.comments,
    now: NOW,
  },
  { recentLimit: 0 },
);

describe("deriveWorkspaceAssetBoard", () => {
  it("pages live assets newest-first with whole-scope totals and zero-filled breakdowns", () => {
    const result = deriveWorkspaceAssetBoard(seeds());
    expect(result.total).toBe(4);
    expect(result.assets?.map((row) => row.asset_id)).toEqual([A5, A3, A2, A1]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_type).toEqual([
      { type: "image", count: 1 },
      { type: "video", count: 0 },
      { type: "audio", count: 0 },
      { type: "model3d", count: 0 },
      { type: "splat", count: 0 },
      { type: "texture", count: 0 },
      { type: "dataset", count: 1 },
      { type: "lora", count: 1 },
      { type: "scene", count: 1 },
      { type: "resource", count: 0 },
    ]);
    expect(result.by_status).toEqual([
      { status: "pending", count: 0 },
      { status: "processing", count: 1 },
      { status: "ready", count: 3 },
      { status: "failed", count: 0 },
      { status: "deleted", count: 0 },
    ]);
  });

  it("composes each row from the canonical single-asset overview derivation", () => {
    const row = deriveWorkspaceAssetBoard(seeds()).assets?.find((item) => item.asset_id === A1);
    expect(row).toEqual({
      asset_id: a1Overview.asset_id,
      asset_name: a1Overview.asset_name,
      asset_type: a1Overview.asset_type,
      status: a1Overview.status,
      version: a1Overview.version,
      project_id: a1Overview.project_id,
      project_name: a1Overview.project_name,
      created_at: a1Overview.created_at,
      published: a1Overview.published,
      counts: a1Overview.counts,
    });
    expect(row?.published).toBe(true);
    expect(row?.counts).toEqual({
      versions: 2,
      upstream: 1,
      downstream: 0,
      comments: 2,
      tags: 1,
    });
  });

  it("uses an Unknown project fallback for an asset whose project is missing", () => {
    const row = deriveWorkspaceAssetBoard(seeds()).assets?.find((item) => item.asset_id === A5);
    expect(row?.project_name).toBe("Unknown project");
  });

  it("filters by asset type with whole-scope counters before the page", () => {
    const result = deriveWorkspaceAssetBoard(seeds(), { type: "image" });
    expect(result.total).toBe(1);
    expect(result.assets?.map((row) => row.asset_id)).toEqual([A1]);
    expect(result.by_type?.find((bucket) => bucket.type === "image")?.count).toBe(1);
    expect(result.by_type?.find((bucket) => bucket.type === "lora")?.count).toBe(0);
    expect(result.by_status?.find((bucket) => bucket.status === "ready")?.count).toBe(1);
  });

  it("filters by lifecycle status without letting deleted assets leak in", () => {
    const result = deriveWorkspaceAssetBoard(seeds(), { status: "processing" });
    expect(result.total).toBe(1);
    expect(result.assets?.map((row) => row.asset_id)).toEqual([A3]);
    expect(deriveWorkspaceAssetBoard(seeds(), { status: "deleted" }).total).toBe(0);
  });

  it("filters by project id and joins the project display name", () => {
    const result = deriveWorkspaceAssetBoard(seeds(), { projectId: P1 });
    expect(result.total).toBe(2);
    expect(result.assets?.map((row) => row.asset_id)).toEqual([A2, A1]);
    expect(result.assets?.every((row) => row.project_name === "Film")).toBe(true);
  });

  it("bounds only the page, leaving the total and breakdowns unchanged", () => {
    const result = deriveWorkspaceAssetBoard(seeds(), { limit: 2 });
    expect(result.assets?.map((row) => row.asset_id)).toEqual([A5, A3]);
    expect(result.total).toBe(4);
    expect(result.by_type?.find((bucket) => bucket.type === "dataset")?.count).toBe(1);
  });

  it("breaks equal created_at ties by descending asset id", () => {
    const tied = seeds({
      assets: [
        asset(A1, P1, "image", 30),
        asset(A2, P1, "image", 30),
      ],
    });
    expect(deriveWorkspaceAssetBoard(tied).assets?.map((row) => row.asset_id)).toEqual([A2, A1]);
  });

  it("returns a zero-filled empty board for empty stores", () => {
    const result = deriveWorkspaceAssetBoard(
      seeds({ assets: [], assetVersions: [], relationships: [], comments: [] }),
    );
    expect(result.total).toBe(0);
    expect(result.assets).toEqual([]);
    expect(result.by_type?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.by_status?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.generated_at).toBe(NOW);
  });
});

describe("validateWorkspaceAssetBoardArgs", () => {
  it("accepts omitted, valid and boundary options", () => {
    expect(() => validateWorkspaceAssetBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceAssetBoardArgs({ type: "lora", status: "ready", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ type: "unknown" as "image" }, "type"],
    [{ status: "unknown" as "ready" }, "status"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid option %o with a 422 naming %s", (options, field) => {
    try {
      validateWorkspaceAssetBoardArgs(options);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as ApiError).details).toEqual([
        expect.objectContaining({ field }),
      ]);
    }
  });
});

describe("workspaceAssetBoardQueryParams", () => {
  it("omits unset filters and maps option names to router query names", () => {
    expect(workspaceAssetBoardQueryParams()).toEqual({
      type: undefined,
      status: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceAssetBoardQueryParams({ type: "lora", status: "ready", projectId: P1, limit: 3 }),
    ).toEqual({ type: "lora", status: "ready", project_id: P1, limit: 3 });
  });

  it("uses a 20-item default page bound", () => {
    expect(DEFAULT_WORKSPACE_ASSET_BOARD_LIMIT).toBe(20);
  });
});
