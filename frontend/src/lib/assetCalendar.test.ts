import { describe, expect, it } from "vitest";

import type { Asset, Project } from "./types";
import {
  assetCalendarQueryParams,
  DEFAULT_CALENDAR_LIMIT,
  deriveAssetCalendar,
  validateAssetCalendarArgs,
} from "./assetCalendar";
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

function asset(id: string, projectId: string, createdAt: string, type: Asset["type"]): Asset {
  return {
    id,
    project_id: projectId,
    type,
    name: `Asset ${id.slice(-1)}`,
    creator_id: ACTOR,
    version: 1,
    storage: { key: `Output/${id}.png`, size_bytes: 1024, content_type: "image/png" },
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function seeds() {
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const assets: Asset[] = [
    asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-01-02T00:00:00.000Z", "image"),
    asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-01-02T09:00:00.000Z", "video"),
    asset("0b5c1e2a-2000-4000-8000-000000000003", P1, "2026-01-03T00:00:00.000Z", "image"),
    asset("0b5c1e2a-2000-4000-8000-000000000004", P2, "2026-01-04T00:00:00.000Z", "dataset"),
    {
      ...asset("0b5c1e2a-2000-4000-8000-000000000005", P1, "2026-01-05T00:00:00.000Z", "image"),
      status: "deleted",
    },
  ];
  return { assets, projects, now: REFERENCE_NOW };
}

describe("deriveAssetCalendar", () => {
  it("buckets live assets into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_assets).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_assets,
    );
    expect(calendar.newest_asset_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("zero-fills each day's per-type breakdown over the canonical asset type order", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now);
    const types = calendar.by_type?.map((bucket) => bucket.type);
    expect(types).toContain("image");
    expect(types).toContain("video");
    expect(types).toContain("dataset");
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_type?.map((bucket) => bucket.type)).toEqual(types);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "image")?.count).toBe(1);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "video")?.count).toBe(1);
    expect(jan2?.by_type?.find((bucket) => bucket.type === "dataset")?.count).toBe(0);
  });

  it("keeps the whole-scope by_type in lockstep with the asset feed", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now);
    expect((calendar.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_assets,
    );
    const byType = new Map((calendar.by_type ?? []).map((bucket) => [bucket.type, bucket.count]));
    expect(byType.get("image")).toBe(2);
    expect(byType.get("video")).toBe(1);
    expect(byType.get("dataset")).toBe(1);
  });

  it("scopes to one project", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now, { projectId: P2 });
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(calendar.total_assets).toBe(1);
    expect(calendar.by_type?.find((bucket) => bucket.type === "dataset")?.count).toBe(1);
    expect(calendar.by_type?.find((bucket) => bucket.type === "image")?.count).toBe(0);
  });

  it("filters by a canonical asset type after scoping", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now, { type: "image" });
    expect(calendar.total_assets).toBe(2);
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
    expect(calendar.by_type?.find((bucket) => bucket.type === "video")?.count).toBe(0);
  });

  it("bounds only the day page, leaving totals and by_type untouched", () => {
    const s = seeds();
    const full = deriveAssetCalendar(s.assets, s.projects, s.now);
    const limited = deriveAssetCalendar(s.assets, s.projects, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_assets).toBe(full.total_assets);
    expect(limited.by_type).toEqual(full.by_type);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveAssetCalendar(s.assets, s.projects, s.now, { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_assets).toBe(0);
    expect(calendar.by_type?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(calendar.newest_asset_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateAssetCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateAssetCalendarArgs()).not.toThrow();
    expect(() => validateAssetCalendarArgs({ projectId: P1, type: "image", limit: 1 })).not.toThrow();
    expect(() => validateAssetCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed filters and out-of-range limits", () => {
    expect(() => validateAssetCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateAssetCalendarArgs({ type: "unknown" as never })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateAssetCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("assetCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(assetCalendarQueryParams()).toEqual({
      project_id: undefined,
      type: undefined,
      limit: undefined,
    });
    expect(assetCalendarQueryParams({ projectId: P1, type: "image", limit: 5 })).toEqual({
      project_id: P1,
      type: "image",
      limit: 5,
    });
  });
});
