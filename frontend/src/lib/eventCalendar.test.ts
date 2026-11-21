import { describe, expect, it } from "vitest";

import { JOB_EVENT_TYPES } from "./eventStats";
import type { Job, JobEvent, JobEventType, Project } from "./types";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveEventCalendar,
  eventCalendarQueryParams,
  validateEventCalendarArgs,
} from "./eventCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const J1 = "0b5c1e2a-5400-4000-8000-000000000001";
const J2 = "0b5c1e2a-5400-4000-8000-000000000002";
const J3 = "0b5c1e2a-5400-4000-8000-000000000003";

function project(id: string, name: string): Project {
  return {
    id,
    name,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    archived: false,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function job(id: string, project_id: string): Job {
  return {
    id,
    project_id,
    operation_id: "dataset-prep",
    schema_version: "1",
    status: "succeeded",
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

function event(job_id: string, seq: number, type: JobEventType, timestamp: string): JobEvent {
  return { job_id, seq, type, timestamp };
}

function seeds() {
  const projects = [project(P1, "Film One"), project(P2, "Film Two"), project(QUIET, "Quiet")];
  const jobs = [job(J1, P1), job(J2, P1), job(J3, P2)];
  const events: JobEvent[] = [
    event(J1, 0, "status", "2026-01-02T01:00:00Z"),
    event(J1, 1, "progress", "2026-01-02T02:00:00Z"),
    event(J2, 0, "error", "2026-01-02T10:00:00Z"),
    event(J3, 0, "log", "2026-01-03T00:30:00Z"),
  ];
  return { events, jobs, projects, now: REFERENCE_NOW };
}

describe("deriveEventCalendar", () => {
  it("buckets events into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveEventCalendar(s.events, s.jobs, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
    expect(calendar.total).toBe(2);
    expect(calendar.total_events).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_events,
    );
    expect(calendar.newest_event_at).toBe("2026-01-03T00:30:00Z");
  });

  it("zero-fills each day's type breakdown over the canonical event types", () => {
    const s = seeds();
    const calendar = deriveEventCalendar(s.events, s.jobs, s.projects, s.now);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(3);
    expect(jan2?.by_type?.map((bucket) => bucket.type)).toEqual(JOB_EVENT_TYPES);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "progress")?.count).toBe(1);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "error")?.count).toBe(1);
    for (const day of calendar.days ?? []) {
      expect(day.by_type?.map((bucket) => bucket.type)).toEqual(JOB_EVENT_TYPES);
      expect((day.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("keeps the whole-scope by_type in lockstep with all events", () => {
    const s = seeds();
    const calendar = deriveEventCalendar(s.events, s.jobs, s.projects, s.now);
    expect(calendar.by_type?.map((bucket) => bucket.type)).toEqual(JOB_EVENT_TYPES);
    expect((calendar.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_events,
    );
    expect(calendar.by_type?.find((bucket) => bucket.type === "status")?.count).toBe(1);
    expect(calendar.by_type?.find((bucket) => bucket.type === "log")?.count).toBe(1);
  });

  it("scopes by project and event type", () => {
    const s = seeds();
    const scoped = deriveEventCalendar(s.events, s.jobs, s.projects, s.now, { projectId: P1 });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-02"]);
    expect(scoped.total_events).toBe(3);

    const byType = deriveEventCalendar(s.events, s.jobs, s.projects, s.now, { type: "log" });
    expect(byType.total_events).toBe(1);
    expect(byType.days?.map((day) => day.date)).toEqual(["2026-01-03"]);
    expect(byType.by_type?.find((bucket) => bucket.type === "log")?.count).toBe(1);
  });

  it("bounds only the day page, leaving totals and by_type untouched", () => {
    const s = seeds();
    const full = deriveEventCalendar(s.events, s.jobs, s.projects, s.now);
    const limited = deriveEventCalendar(s.events, s.jobs, s.projects, s.now, { limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_events).toBe(full.total_events);
    expect(limited.by_type).toEqual(full.by_type);
    expect(limited.newest_event_at).toBe(full.newest_event_at);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveEventCalendar(s.events, s.jobs, s.projects, s.now, { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_events).toBe(0);
    expect(calendar.by_type?.map((bucket) => bucket.count)).toEqual(JOB_EVENT_TYPES.map(() => 0));
    expect(calendar.newest_event_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("skips orphan events whose parent job is missing", () => {
    const s = seeds();
    const withOrphan = {
      ...s,
      events: [...s.events, event(J1 + "x", 0, "result", "2026-01-05T00:00:00Z")],
    };
    expect(
      deriveEventCalendar(withOrphan.events, withOrphan.jobs, withOrphan.projects, withOrphan.now)
        .total_events,
    ).toBe(4);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateEventCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateEventCalendarArgs()).not.toThrow();
    expect(() => validateEventCalendarArgs({ projectId: P1, type: "status", limit: 1 })).not.toThrow();
    expect(() => validateEventCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids, types and out-of-range limits", () => {
    expect(() => validateEventCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateEventCalendarArgs({ type: "bogus" as JobEventType })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateEventCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("eventCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(eventCalendarQueryParams()).toEqual({
      project_id: undefined,
      type: undefined,
      limit: undefined,
    });
    expect(eventCalendarQueryParams({ projectId: P1, type: "error", limit: 5 })).toEqual({
      project_id: P1,
      type: "error",
      limit: 5,
    });
  });
});
