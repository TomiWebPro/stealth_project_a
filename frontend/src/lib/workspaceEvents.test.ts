import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveEventOverview } from "./eventOverview";
import { JOB_EVENT_TYPES } from "./eventStats";
import type { Job, JobEvent, JobEventType, Project } from "./types";
import {
  DEFAULT_WORKSPACE_EVENT_BOARD_LIMIT,
  deriveWorkspaceEvents,
  validateWorkspaceEventBoardArgs,
  workspaceEventBoardQueryParams,
} from "./workspaceEvents";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const J1 = "0b5c1e2a-2000-4000-8000-000000000001";
const J2 = "0b5c1e2a-2000-4000-8000-000000000002";
const J3 = "0b5c1e2a-2000-4000-8000-000000000003";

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

function job(id: string, projectId: string, operationId: string): Job {
  return {
    id,
    project_id: projectId,
    operation_id: operationId,
    schema_version: "v1",
    status: "running",
    created_by: "creator",
    created_at: at(600),
  };
}

const jobs = [
  job(J1, P1, "lora-train"),
  job(J2, P1, "image-to-video"),
  job(J3, P2, "splat-train"),
];

function event(
  jobId: string,
  seq: number,
  type: JobEventType,
  minutesAgo: number,
  extra: Partial<JobEvent> = {},
): JobEvent {
  return { job_id: jobId, seq, type, timestamp: at(minutesAgo), ...extra };
}

function seeds(): JobEvent[] {
  return [
    event(J1, 1, "status", 120, { status: "running", message: "started" }),
    event(J1, 2, "progress", 90, { progress: 50 }),
    event(J2, 1, "result", 60, { asset_id: "0b5c1e2a-5000-4000-8000-000000000001" }),
    event(J2, 2, "error", 30, { error: { code: "gpu_busy", message: "retry", retryable: true } }),
    event(J3, 1, "log", 10, { message: "done" }),
    // Orphan event: no parent job, excluded just like `/events/feed`.
    event(UNKNOWN_PROJECT, 1, "status", 5),
  ];
}

describe("deriveWorkspaceEvents", () => {
  it("pages events newest-first with a whole-scope total and zero-filled type buckets", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW);
    expect(result.total).toBe(5);
    expect(
      (result.events ?? []).map((row) => [row.job_id, row.seq]),
    ).toEqual([
      [J3, 1],
      [J2, 2],
      [J2, 1],
      [J1, 2],
      [J1, 1],
    ]);
    expect(result.generated_at).toBe(NOW);
    const counts = new Map((result.by_type ?? []).map((bucket) => [bucket.type, bucket.count]));
    expect(counts.get("status")).toBe(1);
    expect(counts.get("progress")).toBe(1);
    expect(counts.get("result")).toBe(1);
    expect(counts.get("error")).toBe(1);
    expect(counts.get("log")).toBe(1);
    expect((result.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("breaks equal timestamp ties by descending job id then seq", () => {
    const sameTime = at(10);
    const result = deriveWorkspaceEvents(
      [
        event(J1, 1, "log", 10, { timestamp: sameTime }),
        event(J1, 2, "log", 10, { timestamp: sameTime }),
        event(J2, 1, "log", 10, { timestamp: sameTime }),
      ],
      jobs,
      projects,
      NOW,
    );
    expect((result.events ?? []).map((row) => [row.job_id, row.seq])).toEqual([
      [J2, 1],
      [J1, 2],
      [J1, 1],
    ]);
  });

  it("filters by type while keeping the whole-filtered-scope total and buckets", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { type: "status" });
    expect(result.total).toBe(1);
    expect((result.events ?? []).map((row) => [row.job_id, row.seq])).toEqual([[J1, 1]]);
    const counts = new Map((result.by_type ?? []).map((bucket) => [bucket.type, bucket.count]));
    expect(counts.get("status")).toBe(1);
    expect(counts.get("progress")).toBe(0);
  });

  it("scopes to a project and joins the authoritative project display name", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { projectId: P2 });
    expect(result.total).toBe(1);
    expect(result.events?.[0]?.project_id).toBe(P2);
    expect(result.events?.[0]?.project_name).toBe("Archive");
    expect(result.events?.[0]?.operation_id).toBe("splat-train");
  });

  it("combines type, project and limit filters", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, {
      type: "status",
      projectId: P1,
      limit: 1,
    });
    expect(result.total).toBe(1);
    expect((result.events ?? []).map((row) => [row.job_id, row.seq])).toEqual([[J1, 1]]);
  });

  it("excludes orphan events whose parent job is missing", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { limit: 100 });
    expect(result.total).toBe(5);
    expect((result.events ?? []).some((row) => row.job_id === UNKNOWN_PROJECT)).toBe(false);
  });

  it("composes each row from the canonical single-event overview derivation", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW);
    const row = (result.events ?? []).find((item) => item.job_id === J2 && item.seq === 2)!;
    const overview = deriveEventOverview(J2, 2, { jobs, events: seeds(), projects, now: NOW }, {
      recentLimit: 0,
    });
    expect(row).toEqual({
      job_id: overview.job_id,
      seq: overview.seq,
      type: overview.type,
      operation_id: overview.operation_id,
      project_id: overview.project_id,
      project_name: overview.project_name,
      status: overview.status ?? null,
      progress: overview.progress ?? null,
      message: overview.message ?? null,
      asset_id: overview.asset_id ?? null,
      error: overview.error ?? null,
      timestamp: overview.timestamp,
      counts: overview.counts,
    });
    expect(row.error).toEqual({ code: "gpu_busy", message: "retry", retryable: true });
  });

  it("reuses whole-job overview counts, not the filtered board scope", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { projectId: P1 });
    // P1 has four events across two jobs, but each row's counts describe its own
    // whole job — never the board's filtered scope.
    const first = result.events?.find((row) => row.job_id === J2 && row.seq === 2);
    expect(first?.counts).toEqual({
      total: 2,
      by_type: JOB_EVENT_TYPES.map((type) => ({
        type,
        count: type === "error" ? 1 : type === "result" ? 1 : 0,
      })),
    });
  });

  it("normalizes optional event fields to null", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW);
    const row = (result.events ?? []).find((item) => item.job_id === J3)!;
    expect(row.status).toBeNull();
    expect(row.progress).toBeNull();
    expect(row.asset_id).toBeNull();
    expect(row.error).toBeNull();
  });

  it("bounds only the page: total and type buckets stay whole-scope", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { limit: 2 });
    expect((result.events ?? []).map((row) => [row.job_id, row.seq])).toEqual([
      [J3, 1],
      [J2, 2],
    ]);
    expect(result.total).toBe(5);
    expect((result.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(5);
  });

  it("returns a zero-filled board with an empty page for an empty store", () => {
    const result = deriveWorkspaceEvents([], [], [], NOW);
    expect(result.events).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.by_type?.length).toBe(JOB_EVENT_TYPES.length);
    expect((result.by_type ?? []).every((bucket) => bucket.count === 0)).toBe(true);
    expect(result.generated_at).toBe(NOW);
  });

  it("returns a zero-filled board for an empty filtered scope", () => {
    const result = deriveWorkspaceEvents(seeds(), jobs, projects, NOW, { type: "intermediate" });
    expect(result.events).toEqual([]);
    expect(result.total).toBe(0);
    expect((result.by_type ?? []).every((bucket) => bucket.count === 0)).toBe(true);
  });
});

describe("validateWorkspaceEventBoardArgs", () => {
  it("accepts omitted, valid and fully specified filters", () => {
    expect(() => validateWorkspaceEventBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceEventBoardArgs({ type: "status", projectId: P1, limit: 1 }),
    ).not.toThrow();
    expect(() =>
      validateWorkspaceEventBoardArgs({ type: "log", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ type: "not-a-type" as JobEventType }, "type"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects invalid options %j with the shared 422 envelope", (options, field) => {
    try {
      validateWorkspaceEventBoardArgs(options);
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

describe("workspaceEventBoardQueryParams", () => {
  it("maps camelCase options to the authoritative query parameter names", () => {
    expect(workspaceEventBoardQueryParams()).toEqual({
      type: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(
      workspaceEventBoardQueryParams({ type: "status", projectId: P1, limit: 5 }),
    ).toEqual({ type: "status", project_id: P1, limit: 5 });
  });

  it("uses the same default page size as the backend router", () => {
    expect(DEFAULT_WORKSPACE_EVENT_BOARD_LIMIT).toBe(20);
  });
});
