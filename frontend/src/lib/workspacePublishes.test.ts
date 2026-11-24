import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { derivePublishOverview } from "./publishOverview";
import type { Asset, AssetStatus, AssetType, Project } from "./types";
import {
  DEFAULT_WORKSPACE_PUBLISH_BOARD_LIMIT,
  deriveWorkspacePublishBoard,
  validateWorkspacePublishBoardArgs,
  workspacePublishBoardQueryParams,
} from "./workspacePublishes";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const A1 = "0b5c1e2a-5000-4000-8000-000000000001";
const A2 = "0b5c1e2a-5000-4000-8000-000000000002";
const A3 = "0b5c1e2a-5000-4000-8000-000000000003";
const A4 = "0b5c1e2a-5000-4000-8000-000000000004";
const A5 = "0b5c1e2a-5000-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(600),
    updated_at: at(600),
  };
}

const projects = [project(P1, "Film"), project(P2, "Archive")];

function published(
  id: string,
  projectId: string,
  type: AssetType,
  sizeBytes: number,
  minutesAgo: number,
  overrides: Partial<Asset> = {},
): Asset {
  return {
    id,
    project_id: projectId,
    type,
    name: `asset-${id.slice(-1)}`,
    creator_id: "creator",
    version: 1,
    status: "ready",
    storage: {
      key: `Projects/${projectId}/Output/asset-${id.slice(-1)}.png`,
      size_bytes: sizeBytes,
      content_type: "image/png",
    },
    metadata: {
      publish_receipt: {
        version: 1,
        size_bytes: sizeBytes,
        published_at: at(minutesAgo),
        publisher: "tester",
      },
    },
    created_at: at(minutesAgo + 60),
    updated_at: at(minutesAgo),
    ...overrides,
  };
}

function seeds(): Asset[] {
  return [
    published(A1, P1, "image", 1_000, 120),
    published(A2, P1, "video", 2_000, 60),
    published(A3, P2, "image", 500, 30),
    published(A4, P2, "lora", 300, 10),
    // Orphan project -> the canonical "Unknown project" fallback.
    published(A5, UNKNOWN_PROJECT, "scene", 700, 5),
  ];
}

describe("deriveWorkspacePublishBoard", () => {
  it("pages publications newest-first with a whole-scope total and zero-filled type buckets", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW);
    expect(result.total).toBe(5);
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A5, A4, A3, A2, A1]);
    expect(result.generated_at).toBe(NOW);
    const counts = new Map((result.by_type ?? []).map((bucket) => [bucket.type, bucket.count]));
    expect(counts.get("image")).toBe(2);
    expect(counts.get("video")).toBe(1);
    expect(counts.get("lora")).toBe(1);
    expect(counts.get("scene")).toBe(1);
    expect((result.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("breaks equal published_at ties by descending asset id for deterministic ordering", () => {
    const sameTime = at(10);
    const result = deriveWorkspacePublishBoard(
      [
        published(A1, P1, "image", 100, 10, {
          metadata: { publish_receipt: { version: 1, size_bytes: 100, published_at: sameTime } },
        }),
        published(A2, P1, "image", 100, 10, {
          metadata: { publish_receipt: { version: 1, size_bytes: 100, published_at: sameTime } },
        }),
      ],
      projects,
      NOW,
    );
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A2, A1]);
  });

  it("filters by type while keeping the whole-filtered-scope total and buckets", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, { type: "image" });
    expect(result.total).toBe(2);
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A3, A1]);
    expect(result.publishes?.every((row) => row.asset_type === "image")).toBe(true);
    const counts = new Map((result.by_type ?? []).map((bucket) => [bucket.type, bucket.count]));
    expect(counts.get("image")).toBe(2);
    expect(counts.get("video")).toBe(0);
  });

  it("scopes to a project and joins the authoritative project display name", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, { projectId: P2 });
    expect(result.total).toBe(2);
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A4, A3]);
    expect(result.publishes?.every((row) => row.project_id === P2)).toBe(true);
    expect(result.publishes?.[0]?.project_name).toBe("Archive");
  });

  it("combines type, project and limit filters", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, {
      type: "image",
      projectId: P1,
      limit: 1,
    });
    expect(result.total).toBe(1);
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A1]);
  });

  it("uses the stable fallback name for an orphan asset's missing project", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW);
    expect(result.publishes?.[0]?.asset_id).toBe(A5);
    expect(result.publishes?.[0]?.project_name).toBe("Unknown project");
  });

  it("composes each row from the canonical single-publication overview derivation", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW);
    const row = (result.publishes ?? []).find((item) => item.asset_id === A2)!;
    const overview = derivePublishOverview(A2, { assets: seeds(), projects, now: NOW }, {
      recentLimit: 0,
    });
    expect(row).toEqual({
      asset_id: overview.asset_id,
      asset_name: overview.asset_name,
      asset_type: overview.asset_type,
      project_id: overview.project_id,
      project_name: overview.project_name,
      version: overview.version,
      size_bytes: overview.size_bytes,
      published_at: overview.published_at,
      counts: overview.counts,
    });
  });

  it("reuses whole-scope overview counts, not the filtered board scope", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, { projectId: P1 });
    // P1 has two publications, but the overview counts the whole workspace scope.
    expect(result.publishes?.[0]?.counts).toEqual({
      project_published: 2,
      project_bytes: 3_000,
      total_published: 5,
    });
  });

  it("excludes soft-deleted assets and malformed receipts", () => {
    const deleted = "0b5c1e2a-5000-4000-8000-000000000006";
    const malformed = "0b5c1e2a-5000-4000-8000-000000000007";
    const result = deriveWorkspacePublishBoard(
      [
        ...seeds(),
        published(deleted, P1, "image", 1_000, 1, { status: "deleted" as AssetStatus }),
        published(malformed, P1, "image", 1_000, 2, { metadata: {} }),
      ],
      projects,
      NOW,
    );
    expect(result.total).toBe(5);
    const ids = (result.publishes ?? []).map((row) => row.asset_id);
    expect(ids).not.toContain(deleted);
    expect(ids).not.toContain(malformed);
  });

  it("bounds only the page: total and type buckets stay whole-scope", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, { limit: 2 });
    expect(result.publishes?.map((row) => row.asset_id)).toEqual([A5, A4]);
    expect(result.total).toBe(5);
    expect((result.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("returns a zero-filled board with an empty page for an empty store", () => {
    const result = deriveWorkspacePublishBoard([], [], NOW);
    expect(result.publishes).toEqual([]);
    expect(result.total).toBe(0);
    expect((result.by_type ?? []).every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.by_type?.length).toBeGreaterThan(0);
    expect(result.generated_at).toBe(NOW);
  });

  it("returns a zero-filled board for an empty filtered scope", () => {
    const result = deriveWorkspacePublishBoard(seeds(), projects, NOW, { type: "texture" });
    expect(result.publishes).toEqual([]);
    expect(result.total).toBe(0);
    expect((result.by_type ?? []).every((bucket) => bucket.count === 0)).toBe(true);
  });
});

describe("validateWorkspacePublishBoardArgs", () => {
  it("accepts omitted, valid and fully specified filters", () => {
    expect(() => validateWorkspacePublishBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspacePublishBoardArgs({ type: "image", projectId: P1, limit: 1 }),
    ).not.toThrow();
    expect(() =>
      validateWorkspacePublishBoardArgs({ type: "video", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ type: "not-a-type" as AssetType }, "type"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspacePublishBoardArgs(options);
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

describe("workspacePublishBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspacePublishBoardQueryParams()).toEqual({
      type: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspacePublishBoardQueryParams({ type: "image", projectId: P1, limit: 5 }),
    ).toEqual({ type: "image", project_id: P1, limit: 5 });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_PUBLISH_BOARD_LIMIT).toBe(20);
  });
});
