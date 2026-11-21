import { describe, expect, it } from "vitest";

import type { UploadFeedRecord } from "./uploadFeed";
import { UPLOAD_STATUSES } from "./uploadStats";
import type { Project, UploadStatus } from "./types";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveUploadCalendar,
  uploadCalendarQueryParams,
  validateUploadCalendarArgs,
} from "./uploadCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";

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

function ticket(
  upload_id: string,
  project_id: string,
  status: UploadStatus,
  created_at: string,
): UploadFeedRecord {
  return {
    upload_id,
    project_id,
    status,
    size_bytes: 1000,
    declared_size: status === "complete" ? 1000 : 2000,
    filename: `${upload_id.slice(-1)}.png`,
    content_type: "image/png",
    created_at,
    expires_at: "2026-01-10T00:00:00.000Z",
  };
}

function seeds() {
  const U1 = "0b5c1e2a-7000-4000-8000-000000000001";
  const U2 = "0b5c1e2a-7000-4000-8000-000000000002";
  const U3 = "0b5c1e2a-7000-4000-8000-000000000003";
  const U4 = "0b5c1e2a-7000-4000-8000-000000000004";
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const uploads: UploadFeedRecord[] = [
    ticket(U1, P1, "complete", "2026-01-02T00:00:00.000Z"),
    ticket(U2, P1, "pending", "2026-01-02T09:00:00.000Z"),
    ticket(U3, P1, "complete", "2026-01-03T00:00:00.000Z"),
    ticket(U4, P2, "pending", "2026-01-04T00:00:00.000Z"),
  ];
  return { uploads, projects, now: REFERENCE_NOW };
}

describe("deriveUploadCalendar", () => {
  it("buckets live tickets into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveUploadCalendar(s.uploads, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_uploads).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_uploads,
    );
    expect(calendar.newest_upload_at).toBe("2026-01-04T00:00:00.000Z");
  });

  it("zero-fills each day's per-status breakdown over the canonical statuses", () => {
    const s = seeds();
    const calendar = deriveUploadCalendar(s.uploads, s.projects, s.now);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_status?.map((bucket) => bucket.status)).toEqual(UPLOAD_STATUSES);
    expect(jan2?.by_status?.find((bucket) => bucket.status === "complete")?.count).toBe(1);
    expect(jan2?.by_status?.find((bucket) => bucket.status === "pending")?.count).toBe(1);
    for (const day of calendar.days ?? []) {
      expect(day.by_status?.map((bucket) => bucket.status)).toEqual(UPLOAD_STATUSES);
      expect((day.by_status ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
        day.count,
      );
    }
  });

  it("keeps the whole-scope by_status in lockstep with the ticket total", () => {
    const s = seeds();
    const calendar = deriveUploadCalendar(s.uploads, s.projects, s.now);
    expect(calendar.by_status?.map((bucket) => bucket.status)).toEqual(UPLOAD_STATUSES);
    expect((calendar.by_status ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_uploads,
    );
    expect(calendar.by_status?.find((bucket) => bucket.status === "complete")?.count).toBe(2);
    expect(calendar.by_status?.find((bucket) => bucket.status === "pending")?.count).toBe(2);
  });

  it("scopes to one project", () => {
    const s = seeds();
    const scoped = deriveUploadCalendar(s.uploads, s.projects, s.now, { projectId: P2 });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(scoped.total_uploads).toBe(1);
    expect(scoped.by_status?.find((bucket) => bucket.status === "pending")?.count).toBe(1);

    const filmOne = deriveUploadCalendar(s.uploads, s.projects, s.now, { projectId: P1 });
    expect(filmOne.total_uploads).toBe(3);
    expect(filmOne.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
  });

  it("bounds only the day page, leaving totals and by_status untouched", () => {
    const s = seeds();
    const full = deriveUploadCalendar(s.uploads, s.projects, s.now);
    const limited = deriveUploadCalendar(s.uploads, s.projects, s.now, { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_uploads).toBe(full.total_uploads);
    expect(limited.by_status).toEqual(full.by_status);
    expect(limited.newest_upload_at).toBe(full.newest_upload_at);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveUploadCalendar(s.uploads, s.projects, s.now, { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_uploads).toBe(0);
    expect(calendar.by_status?.map((bucket) => bucket.count)).toEqual(
      UPLOAD_STATUSES.map(() => 0),
    );
    expect(calendar.newest_upload_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateUploadCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateUploadCalendarArgs()).not.toThrow();
    expect(() => validateUploadCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateUploadCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids and out-of-range limits", () => {
    expect(() => validateUploadCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateUploadCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("uploadCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(uploadCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(uploadCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
