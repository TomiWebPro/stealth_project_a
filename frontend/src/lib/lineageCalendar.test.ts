import { describe, expect, it } from "vitest";

import {
  DEFAULT_CALENDAR_LIMIT,
  deriveLineageCalendar,
  lineageCalendarQueryParams,
  validateLineageCalendarArgs,
} from "./lineageCalendar";
import type { AssetRelationshipRecord } from "./lineageStats";
import type { Asset, Project, RelationshipType } from "./types";

const NOW = "2026-03-20T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const P3 = "0b5c1e2a-1000-4000-8000-000000000003";
const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
const A4 = "0b5c1e2a-2000-4000-8000-000000000004";

const PROJECTS: readonly Project[] = [
  { id: P1, org_id: P1, name: "Alpha", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, org_id: P1, name: "Beta", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(id: string, projectId: string, status: Asset["status"] = "ready"): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `Asset ${id.slice(-1)}`,
    status,
    creator_id: "0b5c1e2a-5000-4000-8000-000000000001",
    version: 1,
    storage: { key: `Output/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: NOW,
    updated_at: NOW,
  };
}

const ASSETS: readonly Asset[] = [
  asset(A1, P1),
  asset(A2, P1),
  asset(A3, P2),
  asset(A4, P2, "deleted"),
];

function link(
  id: string,
  from: string,
  to: string,
  type: RelationshipType,
  createdAt: string,
): AssetRelationshipRecord {
  return { id, from_asset_id: from, to_asset_id: to, type, created_at: createdAt };
}

const RELATIONSHIPS: readonly AssetRelationshipRecord[] = [
  link("0b5c1e2a-4000-4000-8000-000000000001", A1, A2, "derived_from", "2026-03-18T08:00:00.000Z"),
  link("0b5c1e2a-4000-4000-8000-000000000002", A1, A2, "uses_input", "2026-03-18T10:00:00.000Z"),
  link("0b5c1e2a-4000-4000-8000-000000000003", A2, A3, "variant_of", "2026-03-19T08:00:00.000Z"),
  link("0b5c1e2a-4000-4000-8000-000000000004", A3, A1, "related_to", "2026-03-19T11:00:00.000Z"),
  // Link from a soft-deleted source is excluded (matching /lineage/feed + /lineage/stats).
  link("0b5c1e2a-4000-4000-8000-000000000005", A4, A1, "duplicate_of", "2026-03-17T10:00:00.000Z"),
  // Link from an unknown source is excluded as well.
  link("0b5c1e2a-4000-4000-8000-000000000006", "00000000-0000-4000-8000-000000000000", A1, "derived_from", "2026-03-16T10:00:00.000Z"),
];

describe("deriveLineageCalendar", () => {
  it("returns a zero-filled calendar when no relationships are in scope", () => {
    expect(deriveLineageCalendar([], [], [], NOW)).toEqual({
      days: [],
      total: 0,
      total_relationships: 0,
      by_type: [
        { type: "derived_from", count: 0 },
        { type: "variant_of", count: 0 },
        { type: "uses_input", count: 0 },
        { type: "related_to", count: 0 },
        { type: "duplicate_of", count: 0 },
      ],
      newest_relationship_at: null,
      generated_at: NOW,
    });
  });

  it("buckets links into newest-first UTC days with zero-filled per-day types", () => {
    const calendar = deriveLineageCalendar(RELATIONSHIPS, ASSETS, PROJECTS, NOW);

    expect(calendar.total).toBe(2);
    expect(calendar.total_relationships).toBe(4);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.newest_relationship_at).toBe("2026-03-19T11:00:00.000Z");
    expect(calendar.by_type).toEqual([
      { type: "derived_from", count: 1 },
      { type: "variant_of", count: 1 },
      { type: "uses_input", count: 1 },
      { type: "related_to", count: 1 },
      { type: "duplicate_of", count: 0 },
    ]);
    expect(calendar.days).toEqual([
      {
        date: "2026-03-19",
        count: 2,
        by_type: [
          { type: "derived_from", count: 0 },
          { type: "variant_of", count: 1 },
          { type: "uses_input", count: 0 },
          { type: "related_to", count: 1 },
          { type: "duplicate_of", count: 0 },
        ],
      },
      {
        date: "2026-03-18",
        count: 2,
        by_type: [
          { type: "derived_from", count: 1 },
          { type: "variant_of", count: 0 },
          { type: "uses_input", count: 1 },
          { type: "related_to", count: 0 },
          { type: "duplicate_of", count: 0 },
        ],
      },
    ]);
    // Derivation is deterministic regardless of input order.
    expect(
      deriveLineageCalendar([...RELATIONSHIPS].reverse(), [...ASSETS].reverse(), PROJECTS, NOW),
    ).toEqual(calendar);
  });

  it("scopes to one project and zero-fills an unseeded project", () => {
    const scoped = deriveLineageCalendar(RELATIONSHIPS, ASSETS, PROJECTS, NOW, { projectId: P1 });
    expect(scoped.total_relationships).toBe(3);
    expect(scoped.total).toBe(2);
    expect(scoped.newest_relationship_at).toBe("2026-03-19T08:00:00.000Z");
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-03-19", "2026-03-18"]);

    const empty = deriveLineageCalendar(RELATIONSHIPS, ASSETS, PROJECTS, NOW, { projectId: P3 });
    expect(empty).toMatchObject({ days: [], total: 0, total_relationships: 0, newest_relationship_at: null });
    expect(empty.by_type?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("bounds the active-day page without changing whole-scope totals", () => {
    const limited = deriveLineageCalendar(RELATIONSHIPS, ASSETS, PROJECTS, NOW, { limit: 1 });
    expect(limited.days?.map((day) => day.date)).toEqual(["2026-03-19"]);
    expect(limited.total).toBe(2);
    expect(limited.total_relationships).toBe(4);
    expect(limited.newest_relationship_at).toBe("2026-03-19T11:00:00.000Z");
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });

  it("maps options to the live query string", () => {
    expect(lineageCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(lineageCalendarQueryParams({ projectId: P2, limit: 7 })).toEqual({
      project_id: P2,
      limit: 7,
    });
  });
});

describe("validateLineageCalendarArgs", () => {
  it("accepts valid scopes and bounds", () => {
    expect(() => validateLineageCalendarArgs()).not.toThrow();
    expect(() => validateLineageCalendarArgs({ projectId: P1 })).not.toThrow();
    expect(() => validateLineageCalendarArgs({ projectId: P1, limit: 365 })).not.toThrow();
  });

  it.each([
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 366 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("throws a 422 for an invalid argument %j", (options, field) => {
    try {
      validateLineageCalendarArgs(options);
      throw new Error("expected validation to fail");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      expect((cause as { details?: Array<{ field: string }> }).details?.[0]?.field).toBe(field);
    }
  });
});
