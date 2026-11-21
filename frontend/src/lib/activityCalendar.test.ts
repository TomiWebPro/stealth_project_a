import { describe, expect, it } from "vitest";

import type { Asset, Comment, Job } from "./types";
import {
  DEFAULT_CALENDAR_LIMIT,
  activityCalendarQueryParams,
  deriveActivityCalendar,
  validateActivityCalendarArgs,
} from "./activityCalendar";
import { REFERENCE_NOW } from "./mock/data";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const ACTOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

function asset(
  id: string,
  projectId: string,
  created_at: string,
  status: Asset["status"] = "ready",
  updated_at = created_at,
  withReceipt = false,
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `asset-${id.slice(-1)}.png`,
    creator_id: ACTOR,
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    version: 1,
    status,
    created_at,
    updated_at,
    ...(withReceipt
      ? { metadata: { publish_receipt: { publisher: ACTOR, comment: "v1" } } }
      : {}),
  };
}

function job(id: string, projectId: string, created_at: string): Job {
  return {
    id,
    project_id: projectId,
    operation_id: "dataset-prep",
    schema_version: "v1",
    status: "succeeded",
    attempt: 1,
    created_by: ACTOR,
    created_at,
  };
}

function comment(id: string, projectId: string, created_at: string): Comment {
  return {
    id,
    project_id: projectId,
    author_id: ACTOR,
    body: "note",
    created_at,
  };
}

function seeds() {
  const assets = [
    asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-01-02T00:00:00.000Z"),
    // The activity feed includes every asset regardless of status, so this one
    // still contributes an asset event on the same day (matching the backend).
    asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-01-02T12:00:00.000Z", "deleted"),
    // The publish receipt falls on a different UTC day than the asset itself.
    asset(
      "0b5c1e2a-2000-4000-8000-000000000003",
      P2,
      "2026-01-04T00:00:00.000Z",
      "ready",
      "2026-01-05T00:00:00.000Z",
      true,
    ),
  ];
  const jobs = [
    job("0b5c1e2a-3000-4000-8000-000000000001", P1, "2026-01-03T00:00:00.000Z"),
    job("0b5c1e2a-3000-4000-8000-000000000002", P1, "2026-01-03T09:00:00.000Z"),
  ];
  const comments = [comment("0b5c1e2a-6200-4000-8000-000000000001", P1, "2026-01-06T00:00:00.000Z")];
  return { assets, jobs, comments, now: REFERENCE_NOW };
}

describe("deriveActivityCalendar", () => {
  it("buckets events into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-06",
      "2026-01-05",
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(calendar.days?.length);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_events,
    );
    expect(calendar.newest_event_at).toBe("2026-01-06T00:00:00.000Z");
  });

  it("zero-fills each day's per-kind breakdown over the canonical activity kinds", () => {
    const s = seeds();
    const calendar = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now);
    const kinds = calendar.by_kind?.map((bucket) => bucket.kind);
    expect(kinds).toEqual(["asset", "publish", "job", "comment"]);
    const jan3 = calendar.days?.find((day) => day.date === "2026-01-03");
    expect(jan3?.count).toBe(2);
    expect(jan3?.by_kind?.map((bucket) => bucket.kind)).toEqual(kinds);
    expect(jan3?.by_kind?.find((bucket) => bucket.kind === "job")?.count).toBe(2);
    expect(jan3?.by_kind?.find((bucket) => bucket.kind === "comment")?.count).toBe(0);
    // The publish receipt is bucketed by its own timestamp, not the asset's.
    expect(calendar.days?.find((day) => day.date === "2026-01-05")?.by_kind?.find((b) => b.kind === "publish")?.count).toBe(1);
  });

  it("keeps whole-scope by_kind in lockstep with the activity feed", () => {
    const s = seeds();
    const calendar = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now);
    expect((calendar.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_events,
    );
    const byKind = new Map((calendar.by_kind ?? []).map((bucket) => [bucket.kind, bucket.count]));
    // The activity feed emits one asset event per asset regardless of status,
    // so all three assets contribute (parity with the backend feed).
    expect(byKind.get("asset")).toBe(3);
    expect(byKind.get("publish")).toBe(1);
    expect(byKind.get("job")).toBe(2);
    expect(byKind.get("comment")).toBe(1);
  });

  it("bounds only the day page, leaving totals and by_kind untouched", () => {
    const s = seeds();
    const full = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now);
    const limited = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_events).toBe(full.total_events);
    expect(limited.by_kind).toEqual(full.by_kind);
  });

  it("scopes to one project", () => {
    const s = seeds();
    const calendar = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now, {
      projectId: P2,
    });
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-01-05", "2026-01-04"]);
    expect(calendar.total_events).toBe(2);
    expect(calendar.by_kind?.find((b) => b.kind === "asset")?.count).toBe(1);
    expect(calendar.by_kind?.find((b) => b.kind === "job")?.count).toBe(0);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveActivityCalendar(s.assets, s.jobs, s.comments, s.now, {
      projectId: QUIET,
    });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_events).toBe(0);
    expect(calendar.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(calendar.newest_event_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateActivityCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateActivityCalendarArgs()).not.toThrow();
    expect(() => validateActivityCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateActivityCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for a malformed project id and out-of-range limits", () => {
    expect(() => validateActivityCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateActivityCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("activityCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(activityCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(activityCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
