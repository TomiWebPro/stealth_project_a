import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Project } from "./types";
import {
  DEFAULT_WORKSPACE_TAG_BOARD_LIMIT,
  deriveWorkspaceTags,
  validateWorkspaceTagBoardArgs,
  workspaceTagBoardQueryParams,
} from "./workspaceTags";
import type { WorkspaceTagBoardOptions } from "./workspaceTags";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(
  id: string,
  projectId: string,
  createdAt: string,
  tags: string[],
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: id,
    status,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000bb",
    tags,
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

const ASSETS: readonly Asset[] = [
  asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-03-18T08:00:00.000Z", ["Alpha", "Shared", "Alpha"]),
  asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-03-18T07:00:00.000Z", ["beta", "Shared"]),
  asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-03-18T09:00:00.000Z", ["Alpha", "gamma"]),
  asset("0b5c1e2a-2000-4000-8000-000000000004", P2, "2026-03-18T10:00:00.000Z", ["deleted-tag"], "deleted"),
  asset("0b5c1e2a-2000-4000-8000-000000000005", P1, "2026-03-18T06:00:00.000Z", []),
];

const seeds = { assets: ASSETS, projects: PROJECTS, now: NOW };

describe("deriveWorkspaceTags", () => {
  it("pages tags newest-first with a whole-scope total and a zero-filled project breakdown", () => {
    const board = deriveWorkspaceTags(seeds);
    expect(board.generated_at).toBe(NOW);
    expect(board.total).toBe(4);
    expect((board.tags ?? []).map((row) => row.tag)).toEqual(["Alpha", "gamma", "Shared", "beta"]);
    expect(board.tags?.[0]).toMatchObject({
      tag: "Alpha",
      asset_count: 2,
      project_count: 2,
      newest_asset_at: "2026-03-18T09:00:00.000Z",
    });
    expect(board.by_project).toEqual([
      { project_id: P1, tags: 3, tagged_assets: 2, assignments: 4 },
      { project_id: P2, tags: 2, tagged_assets: 1, assignments: 2 },
    ]);
  });

  it("reuses the canonical single-tag overview for every row (counts cannot drift)", () => {
    const board = deriveWorkspaceTags(seeds);
    // "Alpha" is on two live assets (one in each project); repeated tags on one
    // asset count once, matching /tags/{tag}/overview counts.
    expect(board.tags?.[0]?.counts).toEqual({
      tagged_assets: 2,
      tagged_projects: 2,
      scope_assets: 4,
    });
    expect(board.tags?.[3]?.counts).toEqual({
      tagged_assets: 1,
      tagged_projects: 1,
      scope_assets: 4,
    });
  });

  it("bounds only the page: total and breakdown describe the whole scope", () => {
    const board = deriveWorkspaceTags(seeds, { limit: 2 });
    expect((board.tags ?? []).map((row) => row.tag)).toEqual(["Alpha", "gamma"]);
    expect(board.total).toBe(4);
    expect(board.by_project?.reduce((sum, row) => sum + row.tagged_assets, 0)).toBe(3);
  });

  it("narrows only the breakdown by project; rows, row counts and total stay unfiltered", () => {
    const board = deriveWorkspaceTags(seeds, { projectId: P2 });
    expect(board.total).toBe(4);
    expect(board.tags?.map((row) => row.tag)).toEqual(["Alpha", "gamma", "Shared", "beta"]);
    expect(board.tags?.[0]?.counts).toEqual({
      tagged_assets: 2,
      tagged_projects: 2,
      scope_assets: 4,
    });
    expect(board.by_project).toEqual([
      { project_id: P2, tags: 2, tagged_assets: 1, assignments: 2 },
    ]);
  });

  it("returns a zero-filled empty board for an empty asset set (never an error)", () => {
    const board = deriveWorkspaceTags({ assets: [], projects: PROJECTS, now: NOW });
    expect(board.tags).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_project).toEqual([]);
    expect(board.generated_at).toBe(NOW);
  });

  it("throws a normalized 404 for an unknown project", () => {
    try {
      deriveWorkspaceTags(seeds, { projectId: "0b5c1e2a-1000-4000-8000-0000000000ff" });
      throw new Error("expected a 404");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      expect(cause).toMatchObject({ status: 404 });
    }
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_TAG_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceTagBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceTagBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceTagBoardArgs({ projectId: P1, limit: 100 })).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceTagBoardArgs(bad)).toThrowError(ApiError);
    try {
      validateWorkspaceTagBoardArgs(bad);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceTagBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceTagBoardQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    const options: WorkspaceTagBoardOptions = { projectId: P1, limit: 5 };
    expect(workspaceTagBoardQueryParams(options)).toEqual({ project_id: P1, limit: 5 });
  });
});
