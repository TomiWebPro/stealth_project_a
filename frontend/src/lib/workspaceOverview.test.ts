import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Comment, Conversation, Extension, Job, Project, Provider } from "./types";
import {
  DEFAULT_RECENT_LIMIT,
  deriveWorkspaceOverview,
  validateWorkspaceOverviewArgs,
  workspaceOverviewQueryParams,
} from "./workspaceOverview";
import type { WorkspaceOverviewSeeds } from "./workspaceOverview";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "00000000-0000-4000-8000-000000000000";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name: `Project ${id.slice(-1)}`,
    created_by: "0b5c1e2a-0000-4000-8000-000000000002",
    created_at: NOW,
    updated_at: NOW,
  };
}

function provider(id: string, status: Provider["status"]): Provider {
  return { id, name: id, location: "local", status, capabilities: [], metadata: {} };
}

function job(id: string, projectId: string, status: Job["status"], minutesAgo: number): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "text-to-image",
    schema_version: "v1",
    status,
    progress: 0,
    attempt: 1,
    created_by: "user",
    created_at: at(minutesAgo),
  };
}

function asset(
  id: string,
  projectId: string,
  bytes: number,
  minutesAgo: number,
  status?: Asset["status"],
): Asset {
  return {
    id,
    project_id: projectId,
    name: id,
    type: "image",
    creator_id: "creator",
    storage: { key: `Output/${id}`, size_bytes: bytes, content_type: "image/png" },
    created_at: at(minutesAgo),
    updated_at: at(minutesAgo),
    ...(status !== undefined ? { status } : {}),
  };
}

function conversation(id: string, projectId: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: `Conversation ${id.slice(-1)}`,
    created_by: "user",
    created_at: NOW,
    updated_at: NOW,
  };
}

function comment(id: string, projectId: string): Comment {
  return {
    id,
    project_id: projectId,
    author_id: "user",
    body: `Comment ${id.slice(-1)}`,
    created_at: at(3),
  };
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

function seeds(overrides: Partial<WorkspaceOverviewSeeds> = {}): WorkspaceOverviewSeeds {
  return {
    projects: [project(P1), project(P2)],
    providers: [
      provider("a", "available"),
      provider("b", "degraded"),
      provider("c", "unavailable"),
    ],
    assets: [
      asset("a1", P1, 100, 2),
      asset("a2", P1, 200, 8),
      asset("a3", P1, 999, 9, "deleted"),
      asset("a4", P2, 50, 5),
    ],
    conversations: [conversation("c1", P1), conversation("c2", P2)],
    jobs: [
      job("j1", P1, "queued", 1),
      job("j2", P1, "running", 4),
      job("j3", P1, "failed", 6),
      job("j4", P2, "succeeded", 7),
    ],
    comments: [comment("cm1", P1), comment("cm2", P2)],
    extensions: [
      extension("e1", "enabled"),
      extension("e2", "installed"),
      extension("e3", "disabled"),
    ],
    now: NOW,
    ...overrides,
  };
}

describe("deriveWorkspaceOverview", () => {
  it("composes workspace-wide counts, health and a bounded newest-first activity page", () => {
    const result = deriveWorkspaceOverview(seeds());
    expect(result.project_id).toBeNull();
    expect(result.project_name).toBeNull();
    expect(result.counts).toEqual({
      projects: 2,
      assets: 3, // soft-deleted a3 excluded
      conversations: 2,
      jobs: 4,
      comments: 2,
      enabled_extensions: 1,
    });
    expect(result.health).toMatchObject({
      providers: { total: 3, available: 1, degraded: 1, unavailable: 1 },
      jobs: { total: 4, queued: 1, running: 1, failed: 1, active: 2 },
      storage: { used_bytes: 350, object_count: 3, over_quota: false },
      issues: ["failed_jobs_present"],
      ready: true,
    });
    expect(result.recent_activity).toHaveLength(DEFAULT_RECENT_LIMIT);
    expect(result.recent_activity?.map((event) => event.id)).toEqual([
      "job-j1",
      "asset-a1",
      "comment-cm2",
      "comment-cm1",
      "job-j2",
    ]);
    expect(result.generated_at).toBe(NOW);
  });

  it("narrows counts, health and activity to a project while extension trust stays workspace-wide", () => {
    const result = deriveWorkspaceOverview(seeds(), { projectId: P1 });
    expect(result.project_id).toBe(P1);
    expect(result.project_name).toBe("Project 1");
    expect(result.counts).toEqual({
      projects: 1,
      assets: 2,
      conversations: 1,
      jobs: 3,
      comments: 1,
      enabled_extensions: 1,
    });
    expect(result.health).toMatchObject({
      jobs: { total: 3 },
      storage: { used_bytes: 300, object_count: 2 },
      providers: { total: 3 },
    });
    expect(result.recent_activity?.every((event) => event.project_id === P1)).toBe(true);
    expect(result.recent_activity?.map((event) => event.id)).toEqual([
      "job-j1",
      "asset-a1",
      "comment-cm1",
      "job-j2",
      "job-j3",
    ]);
  });

  it("bounds only the activity page, leaving counts and health untouched", () => {
    const result = deriveWorkspaceOverview(seeds(), { recentLimit: 2 });
    expect(result.recent_activity?.map((event) => event.id)).toEqual(["job-j1", "asset-a1"]);
    expect(result.counts.jobs).toBe(4);
    expect(result.health.jobs.total).toBe(4);
  });

  it("returns zero-filled counts and an empty page for empty stores", () => {
    const result = deriveWorkspaceOverview(
      seeds({
        projects: [],
        assets: [],
        conversations: [],
        jobs: [],
        comments: [],
        providers: [],
        extensions: [],
      }),
    );
    expect(result.counts).toEqual({
      projects: 0,
      assets: 0,
      conversations: 0,
      jobs: 0,
      comments: 0,
      enabled_extensions: 0,
    });
    expect(result.recent_activity).toEqual([]);
    expect(result.health.ready).toBe(false);
    expect(result.health.issues).toEqual(["no_available_provider"]);
  });

  it("surfaces a normalized 404 for an unknown project", () => {
    expect(() => deriveWorkspaceOverview(seeds(), { projectId: UNKNOWN })).toThrowError(ApiError);
    try {
      deriveWorkspaceOverview(seeds(), { projectId: UNKNOWN });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });
});

describe("validateWorkspaceOverviewArgs", () => {
  it("accepts omitted options, a valid UUID and in-range limits", () => {
    expect(() => validateWorkspaceOverviewArgs()).not.toThrow();
    expect(() => validateWorkspaceOverviewArgs({ projectId: P1, recentLimit: 1 })).not.toThrow();
    expect(() => validateWorkspaceOverviewArgs({ recentLimit: 50 })).not.toThrow();
  });

  it("rejects a malformed project id with a 422 validation envelope", () => {
    try {
      validateWorkspaceOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it("rejects out-of-range and non-integer recent limits with a 422 envelope", () => {
    for (const recentLimit of [0, 51, 1.5, -1]) {
      try {
        validateWorkspaceOverviewArgs({ recentLimit });
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({
          status: 422,
          code: "validation_error",
          details: [{ field: "recent_limit" }],
        });
      }
    }
  });
});

describe("workspaceOverviewQueryParams", () => {
  it("forwards the optional project scope and recent limit", () => {
    expect(workspaceOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
    expect(workspaceOverviewQueryParams({ projectId: P1, recentLimit: 3 })).toEqual({
      project_id: P1,
      recent_limit: 3,
    });
  });
});
