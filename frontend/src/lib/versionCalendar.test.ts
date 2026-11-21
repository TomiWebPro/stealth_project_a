import { describe, expect, it } from "vitest";

import type { Asset, Project } from "./types";
import type { AssetVersionFeedRecord } from "./versionFeed";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveVersionCalendar,
  validateVersionCalendarArgs,
  versionCalendarQueryParams,
} from "./versionCalendar";
import { REFERENCE_NOW } from "./mock/data";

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

function asset(id: string, projectId: string, createdAt: string): Asset {
  return {
    id,
    project_id: projectId,
    type: "image",
    name: `Asset ${id.slice(-1)}`,
    creator_id: ACTOR,
    version: 1,
    storage: { key: `Output/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function version(assetId: string, number: number, createdAt: string): AssetVersionFeedRecord {
  return { asset_id: assetId, version: number, created_at: createdAt, created_by: ACTOR };
}

function seeds() {
  const A1 = "0b5c1e2a-2000-4000-8000-000000000001";
  const A2 = "0b5c1e2a-2000-4000-8000-000000000002";
  const A3 = "0b5c1e2a-2000-4000-8000-000000000003";
  const A4 = "0b5c1e2a-2000-4000-8000-000000000004";
  const GONE = "0b5c1e2a-2000-4000-8000-000000000005";
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const assets: Asset[] = [
    asset(A1, P1, "2026-01-02T00:00:00.000Z"),
    asset(A2, P1, "2026-01-02T09:00:00.000Z"),
    asset(A3, P1, "2026-01-03T00:00:00.000Z"),
    asset(A4, P2, "2026-01-04T00:00:00.000Z"),
    { ...asset(GONE, P1, "2026-01-05T00:00:00.000Z"), status: "deleted" },
  ];
  const versions: AssetVersionFeedRecord[] = [
    version(A1, 1, "2026-01-02T00:00:00.000Z"),
    version(A2, 1, "2026-01-02T09:00:00.000Z"),
    version(A2, 2, "2026-01-02T10:00:00.000Z"),
    version(A3, 1, "2026-01-03T00:00:00.000Z"),
    version(A3, 2, "2026-01-03T01:00:00.000Z"),
    version(A4, 1, "2026-01-04T00:00:00.000Z"),
    version(GONE, 1, "2026-01-05T00:00:00.000Z"),
  ];
  return { versions, assets, projects, now: REFERENCE_NOW };
}

describe("deriveVersionCalendar", () => {
  it("buckets live versions into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_versions).toBe(6);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_versions,
    );
    expect(calendar.newest_version_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("keeps each day's per-version breakdown ascending and partition-complete", () => {
    const s = seeds();
    const calendar = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now);
    expect(calendar.by_version?.map((bucket) => bucket.version)).toEqual([1, 2]);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(3);
    expect(jan2?.by_version?.map((bucket) => bucket.version)).toEqual([1, 2]);
    expect(jan2?.by_version?.find((bucket) => bucket.version === 1)?.count).toBe(2);
    expect(jan2?.by_version?.find((bucket) => bucket.version === 2)?.count).toBe(1);
    for (const day of calendar.days ?? []) {
      expect((day.by_version ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("keeps the whole-scope by_version in lockstep with the version feed", () => {
    const s = seeds();
    const calendar = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now);
    expect((calendar.by_version ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_versions,
    );
    expect(calendar.by_version?.find((bucket) => bucket.version === 1)?.count).toBe(4);
    expect(calendar.by_version?.find((bucket) => bucket.version === 2)?.count).toBe(2);
  });

  it("scopes to one project and excludes soft-deleted assets", () => {
    const s = seeds();
    const scoped = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now, {
      projectId: P2,
    });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(scoped.total_versions).toBe(1);
    expect(scoped.by_version?.find((bucket) => bucket.version === 2)?.count ?? 0).toBe(0);

    const filmOne = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now, {
      projectId: P1,
    });
    expect(filmOne.total_versions).toBe(5); // the deleted asset's v1 is excluded
  });

  it("bounds only the day page, leaving totals and by_version untouched", () => {
    const s = seeds();
    const full = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now);
    const limited = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_versions).toBe(full.total_versions);
    expect(limited.by_version).toEqual(full.by_version);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveVersionCalendar(s.versions, s.assets, s.projects, s.now, {
      projectId: QUIET,
    });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_versions).toBe(0);
    expect(calendar.by_version).toEqual([]);
    expect(calendar.newest_version_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateVersionCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateVersionCalendarArgs()).not.toThrow();
    expect(() => validateVersionCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateVersionCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids and out-of-range limits", () => {
    expect(() => validateVersionCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateVersionCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("versionCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(versionCalendarQueryParams()).toEqual({
      project_id: undefined,
      limit: undefined,
    });
    expect(versionCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
