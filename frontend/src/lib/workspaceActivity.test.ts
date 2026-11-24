import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveActivityOverview } from "./activityOverview";
import type { ActivityKind, Asset, Comment, Job, Project } from "./types";
import {
  DEFAULT_WORKSPACE_ACTIVITY_BOARD_LIMIT,
  deriveWorkspaceActivity,
  validateWorkspaceActivityBoardArgs,
  workspaceActivityBoardQueryParams,
} from "./workspaceActivity";
import type { WorkspaceActivityBoardOptions } from "./workspaceActivity";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const A1 = "0b5c1e2a-2000-4000-8000-000000000011";
const A2 = "0b5c1e2a-2000-4000-8000-000000000012";
const J1 = "0b5c1e2a-3000-4000-8000-000000000001";
const J2 = "0b5c1e2a-3000-4000-8000-000000000002";
const C1 = "0b5c1e2a-6000-4000-8000-000000000001";
const ACTOR_A = "0b5c1e2a-0000-4000-8000-0000000000aa";
const ACTOR_B = "0b5c1e2a-0000-4000-8000-0000000000bb";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return { id, name, org_id: "org", created_by: ACTOR_A, created_at: at(600), updated_at: NOW };
}

function asset(id: string, projectId: string, minutesAgo: number, publish = false): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id.slice(-4)}`,
    creator_id: ACTOR_A,
    storage: { key: `Output/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: at(minutesAgo),
    updated_at: at(minutesAgo - 1),
    ...(publish
      ? {
          metadata: {
            publish_receipt: {
              publisher: ACTOR_B,
              comment: "Approved",
              sidecar: "receipt.json",
            },
          },
        }
      : {}),
  };
}

function job(id: string, projectId: string, minutesAgo: number): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "image-to-video",
    schema_version: "v1",
    status: "succeeded",
    attempt: 1,
    created_by: ACTOR_A,
    created_at: at(minutesAgo),
  };
}

function comment(id: string, projectId: string, minutesAgo: number): Comment {
  return {
    id,
    project_id: projectId,
    author_id: ACTOR_B,
    body: "Looks good",
    created_at: at(minutesAgo),
  };
}

const projects = [project(P1, "Film"), project(P2, "Archive")];
const assets = [asset(A1, P1, 300, true), asset(A2, P2, 200)];
const jobs = [job(J1, P1, 150), job(J2, P2, 90)];
const comments = [comment(C1, P1, 60)];
const seeds = { assets, jobs, comments, projects, now: NOW };

const ZERO_KINDS = [
  { kind: "asset", count: 0 },
  { kind: "publish", count: 0 },
  { kind: "job", count: 0 },
  { kind: "comment", count: 0 },
] as Array<{ kind: ActivityKind; count: number }>;

describe("deriveWorkspaceActivity", () => {
  it("pages events newest-first with a whole-scope total and zero-filled by_kind buckets", () => {
    const board = deriveWorkspaceActivity(seeds);
    expect(board.total).toBe(6);
    expect(board.generated_at).toBe(NOW);
    expect((board.activities ?? []).map((row) => row.id)).toEqual([
      `comment-${C1}`,
      `job-${J2}`,
      `job-${J1}`,
      `asset-${A2}`,
      `publish-${A1}`,
      `asset-${A1}`,
    ]);
    expect(board.by_kind).toEqual([
      { kind: "asset", count: 2 },
      { kind: "publish", count: 1 },
      { kind: "job", count: 2 },
      { kind: "comment", count: 1 },
    ]);
  });

  it("narrows the scope with the canonical kind filter and zero-fills other buckets", () => {
    const board = deriveWorkspaceActivity(seeds, { kind: "job" });
    expect(board.total).toBe(2);
    expect((board.activities ?? []).map((row) => row.kind)).toEqual(["job", "job"]);
    expect(board.by_kind).toEqual([
      { kind: "asset", count: 0 },
      { kind: "publish", count: 0 },
      { kind: "job", count: 2 },
      { kind: "comment", count: 0 },
    ]);
  });

  it("scopes to one project with a whole-scope total for that project only", () => {
    const board = deriveWorkspaceActivity(seeds, { projectId: P1 });
    expect(board.total).toBe(4);
    expect((board.activities ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(board.activities?.[0]?.project_name).toBe("Film");
    expect(board.by_kind).toEqual([
      { kind: "asset", count: 1 },
      { kind: "publish", count: 1 },
      { kind: "job", count: 1 },
      { kind: "comment", count: 1 },
    ]);
  });

  it("combines the kind and project filters", () => {
    const board = deriveWorkspaceActivity(seeds, { kind: "job", projectId: P2 });
    expect(board.total).toBe(1);
    expect((board.activities ?? []).map((row) => row.id)).toEqual([`job-${J2}`]);
  });

  it("composes each row from the canonical single-event overview derivation", () => {
    const board = deriveWorkspaceActivity(seeds);
    const row = (board.activities ?? []).find((item) => item.id === `publish-${A1}`)!;
    const overview = deriveActivityOverview(`publish-${A1}`, seeds, { recentLimit: 0 });
    expect(row).toEqual({
      id: overview.id,
      kind: overview.kind,
      project_id: overview.project_id,
      project_name: overview.project_name,
      actor_id: overview.actor_id,
      label: overview.label,
      detail: overview.detail,
      timestamp: overview.timestamp,
      tone: overview.tone,
      counts: overview.counts,
    });
    expect(row.kind).toBe("publish");
    expect(row.actor_id).toBe(ACTOR_B);
    expect(row.counts.total_events).toBe(4);
  });

  it("bounds only the page: total and by_kind stay whole-scope", () => {
    const board = deriveWorkspaceActivity(seeds, { limit: 2 });
    expect((board.activities ?? []).map((row) => row.id)).toEqual([
      `comment-${C1}`,
      `job-${J2}`,
    ]);
    expect(board.total).toBe(6);
    expect((board.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(6);
  });

  it("breaks equal timestamp ties by descending event id", () => {
    const sameTime = at(60);
    const tied = [
      { ...asset(A1, P1, 60), created_at: sameTime },
      { ...asset(A2, P1, 60), created_at: sameTime },
    ];
    const board = deriveWorkspaceActivity({ ...seeds, assets: tied, jobs: [], comments: [] });
    expect((board.activities ?? []).map((row) => row.id)).toEqual([
      `asset-${A2}`,
      `asset-${A1}`,
    ]);
  });

  it("falls back to a stable project name for an event whose project is missing", () => {
    const board = deriveWorkspaceActivity({
      ...seeds,
      assets: [asset(A1, "00000000-0000-4000-8000-000000000000", 60)],
      jobs: [],
      comments: [],
    });
    expect(board.activities?.[0]?.project_name).toBe("Unknown project");
  });

  it("returns a zero-filled empty board for an empty store", () => {
    const board = deriveWorkspaceActivity({ assets: [], jobs: [], comments: [], projects: [], now: NOW });
    expect(board.activities).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_kind).toEqual(ZERO_KINDS);
    expect(board.generated_at).toBe(NOW);
  });

  it("returns a zero-filled empty board for an empty filtered scope", () => {
    const board = deriveWorkspaceActivity(seeds, {
      projectId: "0b5c1e2a-1000-4000-8000-0000000000ff",
    });
    expect(board.activities).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_kind).toEqual(ZERO_KINDS);
  });
});

describe("validateWorkspaceActivityBoardArgs", () => {
  it("accepts omitted, valid and fully specified options", () => {
    expect(() => validateWorkspaceActivityBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceActivityBoardArgs({ kind: "job", projectId: P1, limit: 1 }),
    ).not.toThrow();
    expect(() =>
      validateWorkspaceActivityBoardArgs({ kind: "comment", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ kind: "not-a-kind" as "job" }, "kind"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceActivityBoardArgs(options as WorkspaceActivityBoardOptions);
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

describe("workspaceActivityBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceActivityBoardQueryParams()).toEqual({
      kind: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(workspaceActivityBoardQueryParams({ kind: "job", projectId: P1, limit: 5 })).toEqual({
      kind: "job",
      project_id: P1,
      limit: 5,
    });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_ACTIVITY_BOARD_LIMIT).toBe(20);
  });
});
