import { describe, expect, it } from "vitest";

import type { Asset, Conversation, Project } from "./types";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveSearchCalendar,
  searchCalendarQueryParams,
  validateSearchCalendarArgs,
} from "./searchCalendar";

const NOW = "2026-11-20T12:00:00Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";

function project(id: string, name: string, updatedAt: string): Project {
  return {
    id,
    org_id: P1,
    name,
    created_by: "user-1",
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

function asset(
  id: string,
  projectId: string,
  name: string,
  updatedAt: string,
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name,
    status,
    creator_id: "user-1",
    storage: { key: "Output/x.png", size_bytes: 10, content_type: "image/png" },
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

function conversation(
  id: string,
  projectId: string,
  title: string,
  updatedAt: string,
): Conversation {
  return {
    id,
    project_id: projectId,
    title,
    created_by: "user-1",
    created_at: updatedAt,
    updated_at: updatedAt,
  };
}

const PROJECTS: readonly Project[] = [
  project(P1, "Alpha", "2026-11-20T12:00:00Z"),
  project(P2, "Beta", "2026-11-18T09:00:00Z"),
];
const ASSETS: readonly Asset[] = [
  asset("11111111-1111-4111-8111-000000000001", P1, "A1", "2026-11-20T10:00:00Z"),
  asset("11111111-1111-4111-8111-000000000002", P2, "A2", "2026-11-19T08:00:00Z"),
  asset("11111111-1111-4111-8111-000000000003", P1, "Deleted", "2026-11-21T08:00:00Z", "deleted"),
];
const CONVERSATIONS: readonly Conversation[] = [
  conversation("22222222-2222-4222-8222-000000000001", P2, "C2", "2026-11-19T11:00:00Z"),
];

describe("deriveSearchCalendar", () => {
  it("returns a zero-filled calendar when no documents are in scope", () => {
    expect(deriveSearchCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_documents: 0,
      by_kind: [
        { kind: "project", count: 0 },
        { kind: "asset", count: 0 },
        { kind: "conversation", count: 0 },
      ],
      newest_document_at: null,
      generated_at: NOW,
    });
  });

  it("buckets documents into newest-first UTC days with zero-filled per-day kinds", () => {
    const calendar = deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, NOW);

    expect(calendar.total).toBe(3);
    expect(calendar.total_documents).toBe(5);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_document_at).toBe("2026-11-20T12:00:00Z");
    expect(calendar.by_kind).toEqual([
      { kind: "project", count: 2 },
      { kind: "asset", count: 2 },
      { kind: "conversation", count: 1 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-11-20",
        count: 2,
        by_kind: [
          { kind: "project", count: 1 },
          { kind: "asset", count: 1 },
          { kind: "conversation", count: 0 },
        ],
      },
      {
        date: "2026-11-19",
        count: 2,
        by_kind: [
          { kind: "project", count: 0 },
          { kind: "asset", count: 1 },
          { kind: "conversation", count: 1 },
        ],
      },
      {
        date: "2026-11-18",
        count: 1,
        by_kind: [
          { kind: "project", count: 1 },
          { kind: "asset", count: 0 },
          { kind: "conversation", count: 0 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(
      deriveSearchCalendar([...PROJECTS].reverse(), [...ASSETS].reverse(), [...CONVERSATIONS].reverse(), NOW),
    ).toEqual(calendar);
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, NOW, { projectId: P1 });
    expect(scoped.total_documents).toBe(2);
    expect(scoped.newest_document_at).toBe("2026-11-20T12:00:00Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-11-20"]);

    const empty = deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, NOW, { projectId: P3 });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_documents: 0,
      newest_document_at: null,
    });
    expect(empty.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("filters to one document kind with zero-filled complementary buckets", () => {
    const assets = deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, NOW, { kind: "asset" });
    expect(assets.total_documents).toBe(2);
    expect(assets.by_kind).toEqual([
      { kind: "project", count: 0 },
      { kind: "asset", count: 2 },
      { kind: "conversation", count: 0 },
    ]);
    expect(assets.days?.map((day) => day.date)).toEqual(["2026-11-20", "2026-11-19"]);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-11-20"]);
    expect(limited.total).toBe(3);
    expect(limited.total_documents).toBe(5);
    expect(limited.newest_document_at).toBe("2026-11-20T12:00:00Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(searchCalendarQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(searchCalendarQueryParams({ projectId: P2, kind: "conversation", limit: 7 })).toEqual({
      project_id: P2,
      kind: "conversation",
      limit: 7,
    });
  });
});

describe("validateSearchCalendarArgs", () => {
  it("accepts valid scopes, filters and bounds", () => {
    expect(() => validateSearchCalendarArgs()).not.toThrow();
    expect(() => validateSearchCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateSearchCalendarArgs({ kind: "asset" })).not.toThrow();
    expect(() =>
      validateSearchCalendarArgs({ projectId: P1, kind: "conversation", limit: 365 }),
    ).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ kind: "mystery" }, "kind"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateSearchCalendarArgs(options as never);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
