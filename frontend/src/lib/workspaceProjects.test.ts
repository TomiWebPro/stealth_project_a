import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveProjectOverview } from "./projectOverview";
import { deriveWorkspaceHealth } from "./workspaceHealth";
import type { WorkspaceHealthSeeds } from "./workspaceHealth";
import type { Asset, Comment, Conversation, Extension, Job, Presence, Project, Provider } from "./types";
import type { AssetVersionRecord } from "./versionStats";
import {
  DEFAULT_BOARD_LIMIT,
  deriveWorkspaceProjectBoard,
  validateWorkspaceProjectBoardArgs,
  workspaceProjectBoardQueryParams,
} from "./workspaceProjects";
import type { WorkspaceProjectBoardSeeds } from "./workspaceProjects";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";
const P4 = "0b5c1e2a-1000-4000-8000-000000000004";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, minutesAgo: number, archived = false): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name: `Project ${id.slice(-1)}`,
    created_by: "0b5c1e2a-0000-4000-8000-000000000002",
    created_at: at(minutesAgo),
    updated_at: at(minutesAgo),
    archived,
  };
}

function asset(id: string, projectId: string, status?: Asset["status"]): Asset {
  return {
    id,
    project_id: projectId,
    name: id,
    type: "image",
    creator_id: "creator",
    storage: { key: `Output/${id}`, size_bytes: 100, content_type: "image/png" },
    created_at: at(2),
    updated_at: at(2),
    ...(status !== undefined ? { status } : {}),
  };
}

function job(id: string, projectId: string, status: Job["status"]): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "text-to-image",
    schema_version: "v1",
    status,
    progress: 0,
    attempt: 1,
    created_by: "user",
    created_at: at(1),
  };
}

function conversation(id: string, projectId: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `Conversation ${id.slice(-1)}`,
    created_by: "user",
    created_at: at(2),
    updated_at: at(2),
  };
}

function comment(id: string, projectId: string): Comment {
  return { id, project_id: projectId, author_id: "user", body: "hi", created_at: at(3) };
}

function presence(projectId: string, userId: string): Presence {
  return { project_id: projectId, user_id: userId, state: "online", last_seen_at: at(1) };
}

function provider(id: string, status: Provider["status"]): Provider {
  return { id, name: id, location: "local", status, capabilities: [], metadata: {} };
}

function extension(id: string, status: Extension["status"]): Extension {
  return {
    manifest: {
      id,
      name: id,
      version: "1.0.0",
      publisher: "test",
      type: "ui",
      requirements: { app_versions: ">=0.1.0" },
    },
    status,
    installed_at: NOW,
  };
}

function version(assetId: string, versionNumber: number): AssetVersionRecord {
  return { asset_id: assetId, version: versionNumber, created_at: at(2) };
}

function seeds(overrides: Partial<WorkspaceProjectBoardSeeds> = {}): WorkspaceProjectBoardSeeds {
  return {
    projects: [project(P1, 20), project(P2, 10, true), project(P3, 0), project(P4, 0)],
    assets: [
      asset("a1", P1),
      asset("a2", P1, "deleted"),
      asset("a3", P2),
      asset("a4", P3),
    ],
    assetVersions: [version("a1", 1), version("a1", 2), version("a3", 1)],
    conversations: [conversation("c1", P1), conversation("c2", P3)],
    jobs: [job("j1", P1, "queued"), job("j2", P1, "failed"), job("j3", P3, "running")],
    comments: [comment("cm1", P1), comment("cm2", P2)],
    presence: [presence(P1, "u1"), presence(P1, "u2"), presence(P1, "u1")],
    providers: [provider("a", "available"), provider("b", "degraded")],
    extensions: [extension("e1", "enabled"), extension("e2", "installed")],
    now: NOW,
    ...overrides,
  };
}

const boardSeeds = seeds();
const p1Overview = deriveProjectOverview(P1, {
  projects: boardSeeds.projects,
  assets: boardSeeds.assets,
  assetVersions: boardSeeds.assetVersions,
  conversations: boardSeeds.conversations,
  jobs: boardSeeds.jobs,
  comments: boardSeeds.comments,
  presence: boardSeeds.presence,
  now: NOW,
});
const p1HealthSeeds: WorkspaceHealthSeeds = {
  providers: boardSeeds.providers,
  jobs: boardSeeds.jobs,
  assets: boardSeeds.assets,
  extensions: boardSeeds.extensions,
  projects: boardSeeds.projects,
  now: NOW,
};

describe("deriveWorkspaceProjectBoard", () => {
  it("pages all projects newest-first with whole-scope totals and zero-filled lifecycle counts", () => {
    const result = deriveWorkspaceProjectBoard(seeds());
    expect(result.total).toBe(4);
    expect(result.by_lifecycle).toEqual([
      { lifecycle: "active", count: 3 },
      { lifecycle: "archived", count: 1 },
    ]);
    expect(result.projects?.map((row) => row.project_id)).toEqual([P4, P3, P2, P1]);
    expect(result.generated_at).toBe(NOW);
  });

  it("composes each row from the canonical project-overview and workspace-health derivations", () => {
    const result = deriveWorkspaceProjectBoard(seeds());
    const row = result.projects?.find((candidate) => candidate.project_id === P1);
    expect(row).toEqual({
      project_id: P1,
      project_name: "Project 1",
      lifecycle: p1Overview.lifecycle,
      created_at: at(20),
      counts: p1Overview.counts,
      ready: deriveWorkspaceHealth(p1HealthSeeds, { projectId: P1 }).ready,
      issues: deriveWorkspaceHealth(p1HealthSeeds, { projectId: P1 }).issues,
    });
    // Soft-deleted assets, versions and presence are excluded as in the single-project view.
    expect(row?.counts).toEqual({
      assets: 1,
      conversations: 1,
      jobs: 2,
      comments: 1,
      publishes: 0,
      versions: 2,
      collaborators: 2,
    });
    expect(row?.issues).toEqual(["failed_jobs_present"]);
    expect(row?.ready).toBe(true);
  });

  it("filters to one lifecycle while totals and the breakdown describe the filtered scope", () => {
    const archived = deriveWorkspaceProjectBoard(seeds(), { status: "archived" });
    expect(archived.total).toBe(1);
    expect(archived.by_lifecycle).toEqual([
      { lifecycle: "active", count: 0 },
      { lifecycle: "archived", count: 1 },
    ]);
    expect(archived.projects?.map((row) => row.project_id)).toEqual([P2]);
    expect(archived.projects?.[0]?.lifecycle).toBe("archived");

    const active = deriveWorkspaceProjectBoard(seeds(), { status: "active" });
    expect(active.total).toBe(3);
    expect(active.by_lifecycle).toEqual([
      { lifecycle: "active", count: 3 },
      { lifecycle: "archived", count: 0 },
    ]);
    expect(active.projects?.every((row) => row.lifecycle === "active")).toBe(true);
  });

  it("bounds only the page, leaving total and the lifecycle breakdown untouched", () => {
    const result = deriveWorkspaceProjectBoard(seeds(), { limit: 2 });
    expect(result.projects?.map((row) => row.project_id)).toEqual([P4, P3]);
    expect(result.total).toBe(4);
    expect(result.by_lifecycle).toEqual([
      { lifecycle: "active", count: 3 },
      { lifecycle: "archived", count: 1 },
    ]);
    expect(result.projects).toHaveLength(2);
  });

  it("defaults to a 20-item page without changing whole-scope totals", () => {
    const many = Array.from({ length: DEFAULT_BOARD_LIMIT + 3 }, (_, index) =>
      project(`0b5c1e2a-2000-4000-8000-${String(index).padStart(12, "0")}`, index),
    );
    const result = deriveWorkspaceProjectBoard(seeds({ projects: many }));
    expect(result.projects).toHaveLength(DEFAULT_BOARD_LIMIT);
    expect(result.total).toBe(DEFAULT_BOARD_LIMIT + 3);
  });

  it("returns a zero-filled board for empty stores", () => {
    const result = deriveWorkspaceProjectBoard(
      seeds({
        projects: [],
        assets: [],
        assetVersions: [],
        conversations: [],
        jobs: [],
        comments: [],
        presence: [],
        providers: [],
        extensions: [],
      }),
    );
    expect(result.total).toBe(0);
    expect(result.by_lifecycle).toEqual([
      { lifecycle: "active", count: 0 },
      { lifecycle: "archived", count: 0 },
    ]);
    expect(result.projects).toEqual([]);
    expect(result.generated_at).toBe(NOW);
  });
});

describe("validateWorkspaceProjectBoardArgs", () => {
  it("accepts omitted options, a valid lifecycle status and in-range limits", () => {
    expect(() => validateWorkspaceProjectBoardArgs()).not.toThrow();
    expect(() => validateWorkspaceProjectBoardArgs({ status: "active" })).not.toThrow();
    expect(() => validateWorkspaceProjectBoardArgs({ status: "archived", limit: 1 })).not.toThrow();
    expect(() => validateWorkspaceProjectBoardArgs({ limit: 100 })).not.toThrow();
  });

  it("rejects an invalid status with a 422 validation envelope", () => {
    try {
      validateWorkspaceProjectBoardArgs({ status: "done" as "active" });
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "status" }],
      });
    }
  });

  it("rejects out-of-range and non-integer limits with a 422 envelope", () => {
    for (const limit of [0, 101, 1.5, -1]) {
      try {
        validateWorkspaceProjectBoardArgs({ limit });
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toBeInstanceOf(ApiError);
        expect(cause).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "limit" }],
        });
      }
    }
  });
});

describe("workspaceProjectBoardQueryParams", () => {
  it("forwards the optional status and limit", () => {
    expect(workspaceProjectBoardQueryParams()).toEqual({
      status: undefined,
      limit: undefined,
    });
    expect(workspaceProjectBoardQueryParams({ status: "archived", limit: 3 })).toEqual({
      status: "archived",
      limit: 3,
    });
  });
});
