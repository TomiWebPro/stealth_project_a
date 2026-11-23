import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Extension, Job, Project, Provider } from "./types";
import {
  DEFAULT_STORAGE_QUOTA_BYTES,
  deriveWorkspaceHealth,
  validateWorkspaceHealthArgs,
  workspaceHealthQueryParams,
} from "./workspaceHealth";
import type { WorkspaceHealthSeeds } from "./workspaceHealth";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";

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
    created_at: NOW,
  };
}

function asset(id: string, projectId: string, bytes: number, status?: Asset["status"]): Asset {
  return {
    id,
    project_id: projectId,
    name: id,
    type: "image",
    creator_id: "creator",
    storage: { key: `Output/${id}`, size_bytes: bytes, content_type: "image/png" },
    created_at: NOW,
    updated_at: NOW,
    ...(status !== undefined ? { status } : {}),
  };
}

function extension(id: string, status: Extension["status"], signed: boolean, verified: boolean): Extension {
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
    signed,
    verified,
  };
}

function seeds(overrides: Partial<WorkspaceHealthSeeds> = {}): WorkspaceHealthSeeds {
  return {
    projects: [project(P1), project(P2)],
    providers: [
      provider("a", "available"),
      provider("b", "degraded"),
      provider("c", "unavailable"),
    ],
    jobs: [
      job("j1", P1, "queued"),
      job("j2", P1, "running"),
      job("j3", P1, "failed"),
      job("j4", P2, "succeeded"),
    ],
    assets: [
      asset("a1", P1, 100),
      asset("a2", P1, 200),
      asset("a3", P1, 999, "deleted"),
      asset("a4", P2, 50),
    ],
    extensions: [
      extension("e1", "enabled", true, true),
      extension("e2", "installed", true, false),
      extension("e3", "disabled", false, false),
    ],
    now: NOW,
    ...overrides,
  };
}

describe("deriveWorkspaceHealth", () => {
  it("derives the workspace-wide readiness snapshot from the authoritative seeds", () => {
    const result = deriveWorkspaceHealth(seeds());
    expect(result.providers).toEqual({ total: 3, available: 1, degraded: 1, unavailable: 1 });
    expect(result.jobs).toEqual({ total: 4, queued: 1, running: 1, failed: 1, active: 2 });
    expect(result.storage).toEqual({
      used_bytes: 350,
      quota_bytes: DEFAULT_STORAGE_QUOTA_BYTES,
      utilization: 0,
      over_quota: false,
      object_count: 3,
    });
    expect(result.extensions).toEqual({ installed: 3, enabled: 1, signed: 2, verified: 1 });
    expect(result.issues).toEqual(["failed_jobs_present"]);
    expect(result.ready).toBe(true); // failed jobs are advisory
    expect(result.generated_at).toBe(NOW);
  });

  it("narrows jobs and storage to a project while providers/extensions stay workspace-wide", () => {
    const result = deriveWorkspaceHealth(seeds(), { projectId: P1 });
    expect(result.jobs).toEqual({ total: 3, queued: 1, running: 1, failed: 1, active: 2 });
    expect(result.storage).toMatchObject({ used_bytes: 300, object_count: 2 });
    expect(result.providers.total).toBe(3);
    expect(result.extensions.installed).toBe(3);
  });

  it("surfaces a normalized 404 for an unknown project scope", () => {
    expect(() =>
      deriveWorkspaceHealth(seeds(), { projectId: "00000000-0000-4000-8000-000000000000" }),
    ).toThrowError(ApiError);
    try {
      deriveWorkspaceHealth(seeds(), { projectId: "00000000-0000-4000-8000-000000000000" });
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });

  it("marks the workspace unready for blocking issues, sorted canonically", () => {
    const result = deriveWorkspaceHealth(
      seeds({
        providers: [provider("x", "degraded"), provider("y", "unavailable")],
        quotaBytes: 100, // used 350 > 100, plus a failed job
      }),
    );
    expect(result.issues).toEqual([
      "failed_jobs_present",
      "no_available_provider",
      "storage_over_quota",
    ]);
    expect(result.ready).toBe(false);
    expect(result.storage.over_quota).toBe(true);
  });

  it("rounds utilization to four decimals and treats a zero quota as zero utilization", () => {
    const rounded = deriveWorkspaceHealth(seeds({ quotaBytes: 300 }));
    expect(rounded.storage.utilization).toBeCloseTo(1.1667, 4);
    expect(rounded.storage.over_quota).toBe(true);
    const zero = deriveWorkspaceHealth(seeds({ quotaBytes: 0 }));
    expect(zero.storage.utilization).toBe(0);
    expect(zero.storage.over_quota).toBe(false);
  });
});

describe("validateWorkspaceHealthArgs", () => {
  it("accepts a well-formed project id and omits it otherwise", () => {
    expect(() => validateWorkspaceHealthArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateWorkspaceHealthArgs()).not.toThrow();
  });

  it("rejects a malformed project id with a shared 422 envelope", () => {
    try {
      validateWorkspaceHealthArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (cause) {
      expect(cause).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });
});

describe("workspaceHealthQueryParams", () => {
  it("maps the optional project scope to the live query string", () => {
    expect(workspaceHealthQueryParams()).toEqual({ project_id: undefined });
    expect(workspaceHealthQueryParams({ projectId: P1 })).toEqual({ project_id: P1 });
  });
});
