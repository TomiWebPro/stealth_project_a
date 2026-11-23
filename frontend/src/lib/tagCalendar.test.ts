import { describe, expect, it } from "vitest";

import {
  deriveTagCalendar,
  tagCalendarQueryParams,
  validateTagCalendarArgs,
} from "./tagCalendar";
import type { Asset, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: "user", created_at: NOW, updated_at: NOW },
];

function asset(
  id: string,
  projectId: string,
  createdAt: string,
  tags: string[],
  status: Asset["status"] = "ready",
): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: id,
    status,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000bb",
    tags,
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

const ASSETS: readonly Asset[] = [
  asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-03-18T08:00:00.000Z", ["Alpha", "Shared", "Alpha"]),
  asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-03-17T07:00:00.000Z", ["beta", "Shared"]),
  asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-03-18T09:00:00.000Z", ["Alpha", "gamma"]),
  asset("0b5c1e2a-2000-4000-8000-000000000004", P2, "2026-03-18T10:00:00.000Z", ["deleted-tag"], "deleted"),
  // Same-day tie for `gamma` with a larger asset id, so the per-project
  // attribution must use the (created_at, asset_id) tie-break.
  asset("0b5c1e2a-2000-4000-8000-000000000005", P1, "2026-03-18T09:00:00.000Z", ["gamma"]),
];

const seeds = { assets: ASSETS, projects: PROJECTS, now: NOW };

describe("deriveTagCalendar", () => {
  it("returns an empty calendar when no live asset has a tag", () => {
    expect(deriveTagCalendar({ assets: [], projects: PROJECTS, now: NOW })).toEqual({
      days: [],
      total: 0,
      total_tags: 0,
      by_project: [],
      newest_tag_at: null,
      generated_at: NOW,
    });
  });

  it("buckets tags by UTC day newest-first with per-project attribution", () => {
    const calendar = deriveTagCalendar(seeds);
    expect(calendar.generated_at).toBe(NOW);
    expect(calendar.total).toBe(2);
    expect(calendar.total_tags).toBe(4);
    expect((calendar.days ?? []).map((day) => day.date)).toEqual(["2026-03-18", "2026-03-17"]);

    const newestDay = (calendar.days ?? [])[0];
    expect(newestDay?.count).toBe(3); // Alpha, Shared, gamma
    expect(newestDay?.by_project).toEqual([
      { project_id: P1, tags: 2 }, // Shared -> P1, gamma -> P1 (id tie-break)
      { project_id: P2, tags: 1 }, // Alpha -> P2 (09:00 > 08:00)
    ]);

    const olderDay = (calendar.days ?? [])[1];
    expect(olderDay?.count).toBe(1);
    expect(olderDay?.by_project).toEqual([{ project_id: P1, tags: 1 }]);

    // Deleted assets' tags are excluded, and recency is the whole-scope newest
    // tag application with a case-insensitive-equivalent tag tie-break.
    expect(JSON.stringify(calendar)).not.toContain("deleted-tag");
    expect(calendar.newest_tag_at).toBe("2026-03-18T09:00:00.000Z");
  });

  it("is deterministic regardless of asset input order", () => {
    expect(deriveTagCalendar({ ...seeds, assets: [...ASSETS].reverse() })).toEqual(
      deriveTagCalendar(seeds),
    );
  });

  it("counts whole-scope totals before the limit page and scopes to one project", () => {
    const paged = deriveTagCalendar(seeds, { limit: 1 });
    expect(paged.total).toBe(2);
    expect(paged.total_tags).toBe(4);
    expect((paged.days ?? []).map((day) => day.date)).toEqual(["2026-03-18"]);

    const scoped = deriveTagCalendar(seeds, { projectId: P2 });
    expect(scoped.total).toBe(1);
    expect(scoped.total_tags).toBe(2);
    expect((scoped.days ?? [])[0]?.by_project).toEqual([{ project_id: P2, tags: 2 }]);

    // A known project with no tagged assets is empty, never an error.
    const untagged = deriveTagCalendar(
      { assets: [asset("0b5c1e2a-2000-4000-8000-000000000009", P2, NOW, [])], projects: PROJECTS, now: NOW },
      { projectId: P2 },
    );
    expect(untagged.total).toBe(0);
    expect(untagged.total_tags).toBe(0);
  });

  it("throws a normalized 404 for a well-formed but unknown project scope", () => {
    try {
      deriveTagCalendar(seeds, { projectId: "00000000-0000-4000-8000-000000000000" });
      throw new Error("expected a 404");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 404, code: "not_found" });
    }
  });
});

describe("tag calendar query helpers", () => {
  it("mirrors router validation for a malformed project id or out-of-range limit", () => {
    expect(() => validateTagCalendarArgs()).not.toThrow();
    expect(() => validateTagCalendarArgs({ projectId: P1, limit: 365 })).not.toThrow();
    for (const bad of [
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 366 },
      { limit: 1.5 },
    ]) {
      try {
        validateTagCalendarArgs(bad);
        throw new Error("expected validation to fail");
      } catch (cause) {
        expect(cause).toMatchObject({ status: 422, code: "validation_error" });
      }
    }
  });

  it("maps the filter and page onto the live query string", () => {
    expect(tagCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(tagCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
