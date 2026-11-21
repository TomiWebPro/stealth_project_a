import { describe, expect, it } from "vitest";

import type { Comment, Project } from "./types";
import { COMMENT_REFERENCES } from "./commentStats";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  commentCalendarQueryParams,
  deriveCommentCalendar,
  validateCommentCalendarArgs,
} from "./commentCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const ACTOR = "0b5c1e2a-0000-4000-8000-0000000000aa";
const ASSET = "0b5c1e2a-2000-4000-8000-000000000011";

function project(id: string, name: string): Project {
  return {
    id,
    name,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    created_by: ACTOR,
    archived: false,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function comment(id: string, projectId: string, assetId: string | null, createdAt: string): Comment {
  return {
    id,
    project_id: projectId,
    asset_id: assetId,
    author_id: ACTOR,
    body: `Comment ${id.slice(-1)}`,
    created_at: createdAt,
  };
}

function seeds() {
  const C1 = "0b5c1e2a-6200-4000-8000-000000000001";
  const C2 = "0b5c1e2a-6200-4000-8000-000000000002";
  const C3 = "0b5c1e2a-6200-4000-8000-000000000003";
  const C4 = "0b5c1e2a-6200-4000-8000-000000000004";
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const comments: Comment[] = [
    comment(C1, P1, ASSET, "2026-01-02T00:00:00.000Z"),
    comment(C2, P1, null, "2026-01-02T09:00:00.000Z"),
    comment(C3, P1, ASSET, "2026-01-03T00:00:00.000Z"),
    comment(C4, P2, null, "2026-01-04T00:00:00.000Z"),
  ];
  return { comments, projects, now: REFERENCE_NOW };
}

describe("deriveCommentCalendar", () => {
  it("buckets live comments into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveCommentCalendar(s.comments, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_comments).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_comments,
    );
    expect(calendar.newest_comment_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("zero-fills each day's per-reference breakdown over the canonical categories", () => {
    const s = seeds();
    const calendar = deriveCommentCalendar(s.comments, s.projects, s.now);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_reference?.map((bucket) => bucket.reference)).toEqual(COMMENT_REFERENCES);
    expect(jan2?.by_reference?.find((bucket) => bucket.reference === "asset")?.count).toBe(1);
    expect(jan2?.by_reference?.find((bucket) => bucket.reference === "project")?.count).toBe(1);
    for (const day of calendar.days ?? []) {
      expect(day.by_reference?.map((bucket) => bucket.reference)).toEqual(COMMENT_REFERENCES);
      expect((day.by_reference ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
        day.count,
      );
    }
  });

  it("keeps the whole-scope by_reference in lockstep with comment stats", () => {
    const s = seeds();
    const calendar = deriveCommentCalendar(s.comments, s.projects, s.now);
    expect(calendar.by_reference?.map((bucket) => bucket.reference)).toEqual(COMMENT_REFERENCES);
    expect((calendar.by_reference ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_comments,
    );
    expect(calendar.by_reference?.find((bucket) => bucket.reference === "asset")?.count).toBe(2);
    expect(calendar.by_reference?.find((bucket) => bucket.reference === "project")?.count).toBe(2);
  });

  it("scopes to one project", () => {
    const s = seeds();
    const scoped = deriveCommentCalendar(s.comments, s.projects, s.now, { projectId: P2 });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(scoped.total_comments).toBe(1);
    expect(scoped.by_reference?.find((bucket) => bucket.reference === "project")?.count).toBe(1);

    const filmOne = deriveCommentCalendar(s.comments, s.projects, s.now, { projectId: P1 });
    expect(filmOne.total_comments).toBe(3);
    expect(filmOne.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
  });

  it("bounds only the day page, leaving totals and by_reference untouched", () => {
    const s = seeds();
    const full = deriveCommentCalendar(s.comments, s.projects, s.now);
    const limited = deriveCommentCalendar(s.comments, s.projects, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_comments).toBe(full.total_comments);
    expect(limited.by_reference).toEqual(full.by_reference);
    expect(limited.newest_comment_at).toBe(full.newest_comment_at);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveCommentCalendar(s.comments, s.projects, s.now, { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_comments).toBe(0);
    expect(calendar.by_reference?.map((bucket) => bucket.count)).toEqual(
      COMMENT_REFERENCES.map(() => 0),
    );
    expect(calendar.newest_comment_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateCommentCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateCommentCalendarArgs()).not.toThrow();
    expect(() => validateCommentCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateCommentCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids and out-of-range limits", () => {
    expect(() => validateCommentCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateCommentCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("commentCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(commentCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(commentCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
