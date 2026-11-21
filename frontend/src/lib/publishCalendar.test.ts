import { describe, expect, it } from "vitest";

import type { Asset, Project } from "./types";
import { ASSET_TYPES } from "./assetStats";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  derivePublishCalendar,
  publishCalendarQueryParams,
  validatePublishCalendarArgs,
} from "./publishCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const ACTOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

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

function published(
  id: string,
  projectId: string,
  type: Asset["type"],
  publishedAt: string,
): Asset {
  return {
    id,
    project_id: projectId,
    type,
    name: `Asset ${id.slice(-1)}`,
    creator_id: ACTOR,
    version: 1,
    storage: { key: `Publish/${id}.bin`, size_bytes: 1024, content_type: "application/octet-stream" },
    metadata: { publish_receipt: { version: 1, size_bytes: 1024, published_at: publishedAt } },
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: publishedAt,
  };
}

function seeds() {
  const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
  const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
  const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
  const A4 = "0b5c1e2a-2000-4000-8000-000000000004";
  const GONE = "0b5c1e2a-2000-4000-8000-000000000005";
  const BAD = "0b5c1e2a-2000-4000-8000-000000000006";
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const assets: Asset[] = [
    published(A1, P1, "image", "2026-01-02T00:00:00.000Z"),
    published(A2, P1, "video", "2026-01-02T09:00:00.000Z"),
    published(A3, P1, "image", "2026-01-03T00:00:00.000Z"),
    published(A4, P2, "splat", "2026-01-04T00:00:00.000Z"),
    { ...published(GONE, P1, "image", "2026-01-05T00:00:00.000Z"), status: "deleted" },
    { ...published(BAD, P1, "image", "2026-01-06T00:00:00.000Z"), metadata: { publish_receipt: { version: 0 } } },
  ];
  return { assets, projects, now: REFERENCE_NOW };
}

describe("derivePublishCalendar", () => {
  it("buckets live publishes into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = derivePublishCalendar(s.assets, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_published).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_published,
    );
    expect(calendar.newest_published_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("zero-fills each day's per-type breakdown over the canonical asset types", () => {
    const s = seeds();
    const calendar = derivePublishCalendar(s.assets, s.projects, s.now);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_type?.map((bucket) => bucket.type)).toEqual(ASSET_TYPES);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "image")?.count).toBe(1);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "video")?.count).toBe(1);
    for (const day of calendar.days ?? []) {
      expect((day.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("keeps the whole-scope by_type in lockstep with the publish feed", () => {
    const s = seeds();
    const calendar = derivePublishCalendar(s.assets, s.projects, s.now);
    expect(calendar.by_type?.map((bucket) => bucket.type)).toEqual(ASSET_TYPES);
    expect((calendar.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_published,
    );
    expect(calendar.by_type?.find((bucket) => bucket.type === "image")?.count).toBe(2);
    expect(calendar.by_type?.find((bucket) => bucket.type === "splat")?.count).toBe(1);
  });

  it("scopes to one project and excludes soft-deleted / malformed receipts", () => {
    const s = seeds();
    const scoped = derivePublishCalendar(s.assets, s.projects, s.now, { projectId: P2 });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(scoped.total_published).toBe(1);
    expect(scoped.by_type?.find((bucket) => bucket.type === "splat")?.count).toBe(1);

    const filmOne = derivePublishCalendar(s.assets, s.projects, s.now, { projectId: P1 });
    expect(filmOne.total_published).toBe(3); // deleted + malformed receipts excluded
    expect(filmOne.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
  });

  it("bounds only the day page, leaving totals and by_type untouched", () => {
    const s = seeds();
    const full = derivePublishCalendar(s.assets, s.projects, s.now);
    const limited = derivePublishCalendar(s.assets, s.projects, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_published).toBe(full.total_published);
    expect(limited.by_type).toEqual(full.by_type);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = derivePublishCalendar(s.assets, s.projects, s.now, { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_published).toBe(0);
    expect(calendar.by_type?.map((bucket) => bucket.count)).toEqual(ASSET_TYPES.map(() => 0));
    expect(calendar.newest_published_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validatePublishCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validatePublishCalendarArgs()).not.toThrow();
    expect(() => validatePublishCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validatePublishCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids and out-of-range limits", () => {
    expect(() => validatePublishCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validatePublishCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("publishCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(publishCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(publishCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
