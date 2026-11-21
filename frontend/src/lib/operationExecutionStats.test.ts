import { describe, expect, it } from "vitest";

import type { Job } from "./types";
import { JOB_STATUSES } from "./jobStats";
import {
  deriveOperationExecutionStats,
  operationExecutionStatsQueryParams,
  validateOperationExecutionStatsArgs,
} from "./operationExecutionStats";
import { JOBS, PROJECTS, REFERENCE_NOW } from "./mock/data";

const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";

function job(id: string, overrides: Partial<Job> = {}): Job {
  return {
    id,
    project_id: filmId,
    operation_id: "lora-train",
    schema_version: "v1",
    status: "succeeded",
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("deriveOperationExecutionStats", () => {
  it("zero-fills every lifecycle status and derives an empty snapshot without error", () => {
    expect(deriveOperationExecutionStats("lora-train", [], REFERENCE_NOW)).toEqual({
      operation_id: "lora-train",
      total: 0,
      by_status: JOB_STATUSES.map((status) => ({ status, count: 0 })),
      succeeded: 0,
      failed: 0,
      canceled: 0,
      success_rate: 0.0,
      in_flight: 0,
      completed: 0,
      average_duration_seconds: null,
      newest_job_at: null,
      generated_at: REFERENCE_NOW,
    });
  });

  it("counts only jobs for the requested operation", () => {
    const stats = deriveOperationExecutionStats(
      "lora-train",
      [
        job("a", { operation_id: "lora-train", status: "succeeded" }),
        job("b", { operation_id: "lora-train", status: "failed" }),
        job("c", { operation_id: "dataset-prep", status: "succeeded" }),
      ],
      REFERENCE_NOW,
    );
    expect(stats.operation_id).toBe("lora-train");
    expect(stats.total).toBe(2);
    expect(stats.succeeded).toBe(1);
    expect(stats.failed).toBe(1);
    expect(stats.success_rate).toBe(0.5);
  });

  it("excludes canceled and in-flight jobs from the success rate and tracks counters", () => {
    const stats = deriveOperationExecutionStats(
      "lora-train",
      [
        job("a", { status: "succeeded" }),
        job("b", { status: "failed" }),
        job("c", { status: "canceled" }),
        job("d", { status: "queued" }),
        job("e", { status: "running" }),
      ],
      REFERENCE_NOW,
    );
    expect(stats.success_rate).toBe(0.5);
    expect(stats.in_flight).toBe(2);
    expect(stats.completed).toBe(3);
    expect(stats.canceled).toBe(1);
  });

  it("averages wall-clock duration only over jobs with both endpoints", () => {
    const stats = deriveOperationExecutionStats(
      "lora-train",
      [
        job("a", {
          status: "succeeded",
          started_at: "2026-01-01T00:00:00.000Z",
          finished_at: "2026-01-01T00:01:00.000Z",
        }),
        job("b", {
          status: "failed",
          started_at: "2026-01-01T00:00:00.000Z",
          finished_at: "2026-01-01T00:03:00.000Z",
        }),
        job("c", { status: "running", started_at: "2026-01-01T00:00:00.000Z" }),
      ],
      REFERENCE_NOW,
    );
    expect(stats.average_duration_seconds).toBe(120);
  });

  it("reports the newest seeded job creation time", () => {
    const stats = deriveOperationExecutionStats(
      "lora-train",
      [
        job("a", { created_at: "2026-01-01T00:00:00.000Z" }),
        job("b", { created_at: "2026-02-01T00:00:00.000Z" }),
      ],
      REFERENCE_NOW,
    );
    expect(stats.newest_job_at).toBe("2026-02-01T00:00:00.000Z");
  });

  it("mirrors the backend snapshot over the authoritative seeds", () => {
    const operationId = JOBS[0]?.operation_id ?? "lora-train";
    const stats = deriveOperationExecutionStats(operationId, JOBS, REFERENCE_NOW);
    expect(stats.total).toBe(JOBS.filter((candidate) => candidate.operation_id === operationId).length);
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect((stats.by_status ?? []).reduce((sum, entry) => sum + entry.count, 0)).toBe(
      stats.total,
    );
  });

  it("scopes the derivation to one project", () => {
    const operationId = JOBS[0]?.operation_id ?? "lora-train";
    const stats = deriveOperationExecutionStats(operationId, JOBS, REFERENCE_NOW, {
      projectId: filmId,
    });
    expect(stats.total).toBe(
      JOBS.filter(
        (candidate) => candidate.operation_id === operationId && candidate.project_id === filmId,
      ).length,
    );
  });
});

describe("validateOperationExecutionStatsArgs", () => {
  it("rejects a malformed project id with a 422 envelope", () => {
    expect(() => validateOperationExecutionStatsArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({
        status: 422,
        code: "validation_error",
        details: [expect.objectContaining({ field: "project_id" })],
      }),
    );
  });

  it("accepts a valid uuid or an omitted scope", () => {
    expect(() => validateOperationExecutionStatsArgs()).not.toThrow();
    expect(() => validateOperationExecutionStatsArgs({ projectId: filmId })).not.toThrow();
  });
});

describe("operationExecutionStatsQueryParams", () => {
  it("maps the project scope to the authoritative query string", () => {
    expect(operationExecutionStatsQueryParams()).toEqual({ project_id: undefined });
    expect(operationExecutionStatsQueryParams({ projectId: "p1" })).toEqual({ project_id: "p1" });
  });
});
