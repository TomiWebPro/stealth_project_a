import { describe, expect, it } from "vitest";

import {
  DEFAULT_CALENDAR_LIMIT,
  deriveRetryCalendar,
  retryCalendarQueryParams,
  validateRetryCalendarArgs,
} from "./retryCalendar";
import type { Job, Project } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";
const J1 = "0b5c1e2a-3000-4000-8000-000000000001";
const J2 = "0b5c1e2a-3000-4000-8000-000000000002";
const J3 = "0b5c1e2a-3000-4000-8000-000000000003";
const J4 = "0b5c1e2a-3000-4000-8000-000000000004";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

function job(id: string, projectId: string, status: Job["status"], createdAt: string, finishedAt?: string): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "lora-train",
    schema_version: "1.0",
    status,
    attempt: 2,
    created_by: "user",
    created_at: createdAt,
    ...(finishedAt ? { finished_at: finishedAt } : {}),
  };
}

const JOBS: readonly Job[] = [
  job(J1, P1, "failed", "2026-03-18T08:00:00.000Z", "2026-03-18T09:00:00.000Z"),
  job(J2, P1, "succeeded", "2026-03-19T08:00:00.000Z", "2026-03-19T08:10:00.000Z"),
  job(J3, P2, "running", "2026-03-19T11:00:00.000Z"),
  job(J4, P2, "queued", "2026-03-17T10:00:00.000Z"),
];

const RETRIES = [
  { job_id: J1 },
  { job_id: J1 },
  { job_id: J2 },
  { job_id: J3 },
  { job_id: J4 },
  { job_id: "00000000-0000-4000-8000-000000000000" }, // orphan
];

describe("deriveRetryCalendar", () => {
  it("returns a zero-filled calendar when nothing was retried", () => {
    expect(deriveRetryCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_jobs: 0,
      total_retries: 0,
      by_status: [
        { status: "queued", jobs: 0 },
        { status: "running", jobs: 0 },
        { status: "succeeded", jobs: 0 },
        { status: "failed", jobs: 0 },
        { status: "canceled", jobs: 0 },
      ],
      newest_retry_at: null,
      generated_at: NOW,
    });
  });

  it("buckets retried jobs into newest-first UTC days with zero-filled per-day statuses", () => {
    const calendar = deriveRetryCalendar(RETRIES, JOBS, PROJECTS, NOW);

    expect(calendar.total).toBe(3);
    expect(calendar.total_jobs).toBe(4);
    expect(calendar.total_retries).toBe(5); // duplicate ledger entry for J1 counted twice
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_retry_at).toBe("2026-03-19T11:00:00.000Z");
    expect(calendar.by_status).toEqual([
      { status: "queued", jobs: 1 },
      { status: "running", jobs: 1 },
      { status: "succeeded", jobs: 1 },
      { status: "failed", jobs: 1 },
      { status: "canceled", jobs: 0 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-03-19",
        count: 2,
        by_status: [
          { status: "queued", jobs: 0 },
          { status: "running", jobs: 1 },
          { status: "succeeded", jobs: 1 },
          { status: "failed", jobs: 0 },
          { status: "canceled", jobs: 0 },
        ],
      },
      {
        date: "2026-03-18",
        count: 1,
        by_status: [
          { status: "queued", jobs: 0 },
          { status: "running", jobs: 0 },
          { status: "succeeded", jobs: 0 },
          { status: "failed", jobs: 1 },
          { status: "canceled", jobs: 0 },
        ],
      },
      {
        date: "2026-03-17",
        count: 1,
        by_status: [
          { status: "queued", jobs: 1 },
          { status: "running", jobs: 0 },
          { status: "succeeded", jobs: 0 },
          { status: "failed", jobs: 0 },
          { status: "canceled", jobs: 0 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(deriveRetryCalendar([...RETRIES].reverse(), [...JOBS].reverse(), PROJECTS, NOW)).toEqual(
      calendar,
    );
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = deriveRetryCalendar(RETRIES, JOBS, PROJECTS, NOW, { projectId: P1 });
    expect(scoped.total_jobs).toBe(2);
    expect(scoped.total_retries).toBe(3);
    expect(scoped.total).toBe(2);
    expect(scoped.newest_retry_at).toBe("2026-03-19T08:10:00.000Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);

    const empty = deriveRetryCalendar(RETRIES, JOBS, PROJECTS, NOW, { projectId: P3 });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_jobs: 0,
      total_retries: 0,
      newest_retry_at: null,
    });
    expect(empty.by_status?.every((bucket) => bucket.jobs === 0)).toBe(true);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveRetryCalendar(RETRIES, JOBS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-03-19"]);
    expect(limited.total).toBe(3);
    expect(limited.total_jobs).toBe(4);
    expect(limited.total_retries).toBe(5);
    expect(limited.newest_retry_at).toBe("2026-03-19T11:00:00.000Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(retryCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(retryCalendarQueryParams({ projectId: P2, limit: 7 })).toEqual({
      project_id: P2,
      limit: 7,
    });
  });
});

describe("validateRetryCalendarArgs", () => {
  it("accepts valid scopes and bounds", () => {
    expect(() => validateRetryCalendarArgs()).not.toThrow();
    expect(() => validateRetryCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateRetryCalendarArgs({ projectId: P1, limit: 365 })).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateRetryCalendarArgs(options);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
