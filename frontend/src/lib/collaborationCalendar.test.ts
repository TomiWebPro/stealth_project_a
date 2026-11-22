import { describe, expect, it } from "vitest";

import type { Comment, Presence, Project } from "./types";
import {
  DEFAULT_CALENDAR_LIMIT,
  collaborationCalendarQueryParams,
  deriveCollaborationCalendar,
  validateCollaborationCalendarArgs,
} from "./collaborationCalendar";

const NOW = "2026-11-20T12:00:00Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

function project(id: string, name: string): Project {
  return {
    id,
    org_id: P1,
    name,
    created_by: "user-1",
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
  };
}

function presence(userId: string, projectId: string, at: string): Presence {
  return { user_id: userId, project_id: projectId, state: "online", last_seen_at: at };
}

function comment(id: string, projectId: string, at: string): Comment {
  return {
    id,
    project_id: projectId,
    author_id: "user-1",
    body: "hello",
    created_at: at,
  };
}

const PROJECTS: readonly Project[] = [project(P1, "Alpha"), project(P2, "Beta")];
const PRESENCES: readonly Presence[] = [
  presence("user-1", P1, "2026-11-20T12:00:00Z"),
  presence("user-2", P2, "2026-11-19T09:00:00Z"),
];
const COMMENTS: readonly Comment[] = [
  comment("11111111-1111-4111-8111-000000000001", P1, "2026-11-20T10:00:00Z"),
  comment("11111111-1111-4111-8111-000000000002", P2, "2026-11-18T11:00:00Z"),
];

describe("deriveCollaborationCalendar", () => {
  it("returns a zero-filled calendar when no signals are in scope", () => {
    expect(deriveCollaborationCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_signals: 0,
      by_kind: [
        { kind: "presence", count: 0 },
        { kind: "comment", count: 0 },
      ],
      newest_signal_at: null,
      generated_at: NOW,
    });
  });

  it("buckets signals into newest-first UTC days with zero-filled per-day kinds", () => {
    const calendar = deriveCollaborationCalendar(PRESENCES, COMMENTS, PROJECTS, NOW);

    expect(calendar.total).toBe(3);
    expect(calendar.total_signals).toBe(4);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_signal_at).toBe("2026-11-20T12:00:00Z");
    expect(calendar.by_kind).toEqual([
      { kind: "presence", count: 2 },
      { kind: "comment", count: 2 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-11-20",
        count: 2,
        by_kind: [
          { kind: "presence", count: 1 },
          { kind: "comment", count: 1 },
        ],
      },
      {
        date: "2026-11-19",
        count: 1,
        by_kind: [
          { kind: "presence", count: 1 },
          { kind: "comment", count: 0 },
        ],
      },
      {
        date: "2026-11-18",
        count: 1,
        by_kind: [
          { kind: "presence", count: 0 },
          { kind: "comment", count: 1 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(
      deriveCollaborationCalendar(
        [...PRESENCES].reverse(),
        [...COMMENTS].reverse(),
        [...PROJECTS].reverse(),
        NOW,
      ),
    ).toEqual(calendar);
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = deriveCollaborationCalendar(PRESENCES, COMMENTS, PROJECTS, NOW, {
      projectId: P1,
    });
    expect(scoped.total_signals).toBe(2);
    expect(scoped.newest_signal_at).toBe("2026-11-20T12:00:00Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-11-20"]);

    const empty = deriveCollaborationCalendar(PRESENCES, COMMENTS, PROJECTS, NOW, {
      projectId: P3,
    });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_signals: 0,
      newest_signal_at: null,
    });
    expect(empty.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("filters to one signal kind with zero-filled complementary buckets", () => {
    const comments = deriveCollaborationCalendar(PRESENCES, COMMENTS, PROJECTS, NOW, {
      signal: "comment",
    });
    expect(comments.total_signals).toBe(2);
    expect(comments.by_kind).toEqual([
      { kind: "presence", count: 0 },
      { kind: "comment", count: 2 },
    ]);
    expect(comments.days?.map((day) => day.date)).toEqual(["2026-11-20", "2026-11-18"]);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveCollaborationCalendar(PRESENCES, COMMENTS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-11-20"]);
    expect(limited.total).toBe(3);
    expect(limited.total_signals).toBe(4);
    expect(limited.newest_signal_at).toBe("2026-11-20T12:00:00Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("selects the newest signal by the (occurred_at, id, signal, project) tie-break", () => {
    const tied = deriveCollaborationCalendar(
      [presence("user-9", P1, "2026-11-20T12:00:00Z")],
      [comment("99999999-9999-4999-8999-000000000000", P2, "2026-11-20T12:00:00Z")],
      PROJECTS,
      NOW,
    );
    // Both signals share the same day; the presence (higher `signal` string)
    // wins the tie-break, so its recency time is still the newest signal.
    expect(tied.newest_signal_at).toBe("2026-11-20T12:00:00Z");
    expect(tied.days?.[0]?.by_kind).toEqual([
      { kind: "presence", count: 1 },
      { kind: "comment", count: 1 },
    ]);
  });

  it("maps options to the live query string", () => {
    expect(collaborationCalendarQueryParams()).toEqual({
      project_id: undefined,
      signal: undefined,
      limit: undefined,
    });
    expect(
      collaborationCalendarQueryParams({ projectId: P2, signal: "presence", limit: 7 }),
    ).toEqual({ project_id: P2, signal: "presence", limit: 7 });
  });
});

describe("validateCollaborationCalendarArgs", () => {
  it("accepts valid scopes, filters and bounds", () => {
    expect(() => validateCollaborationCalendarArgs()).not.toThrow();
    expect(() => validateCollaborationCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateCollaborationCalendarArgs({ signal: "comment" })).not.toThrow();
    expect(() =>
      validateCollaborationCalendarArgs({ projectId: P1, signal: "presence", limit: 365 }),
    ).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ signal: "mystery" }, "signal"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateCollaborationCalendarArgs(options as never);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
