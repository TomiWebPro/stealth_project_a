import { describe, expect, it } from "vitest";

import type { Asset, Comment, Conversation, Job, Message, Project } from "./types";
import type { TimelineSeeds, TimelineUpload } from "./timeline";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveTimelineCalendar,
  timelineCalendarQueryParams,
  validateTimelineCalendarArgs,
} from "./timelineCalendar";
import { REFERENCE_NOW } from "./mock/data";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const ACTOR = "0b5c1e2a-0000-4000-8000-0000000000aa";

function project(id: string, name: string, created_at: string): Project {
  return {
    id,
    org_id: ACTOR,
    name,
    description: `About ${name}`,
    created_by: ACTOR,
    created_at,
    updated_at: created_at,
  };
}

function asset(id: string, projectId: string, created_at: string, status: Asset["status"] = "ready"): Asset {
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
    updated_at: created_at,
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

function conversation(id: string, projectId: string): Conversation {
  return {
    id,
    project_id: projectId,
    title: "Plan",
    created_by: ACTOR,
    created_at: "2026-01-04T00:00:00.000Z",
    updated_at: "2026-01-04T00:00:00.000Z",
    message_count: 1,
  };
}

function message(id: string, conversationId: string, created_at: string): Message {
  return {
    id,
    conversation_id: conversationId,
    role: "user",
    content: "hello",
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

function upload(id: string, projectId: string, created_at: string): TimelineUpload {
  return {
    upload_id: id,
    project_id: projectId,
    filename: "plate.png",
    status: "complete",
    created_at,
  };
}

function seeds(): TimelineSeeds {
  return {
    projects: [
      project(P1, "Moonshot", "2026-01-01T00:00:00.000Z"),
      project(P2, "Brand", "2026-01-01T00:00:00.000Z"),
    ],
    // Two live assets share 2026-01-02: a zero-filled per-kind day breakdown.
    assets: [
      asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-01-02T00:00:00.000Z"),
      asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-01-02T12:00:00.000Z", "deleted"),
      asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-01-02T00:00:00.000Z"),
    ],
    jobs: [
      job("0b5c1e2a-3000-4000-8000-000000000001", P1, "2026-01-03T00:00:00.000Z"),
      job("0b5c1e2a-3000-4000-8000-000000000002", P1, "2026-01-03T09:00:00.000Z"),
    ],
    conversations: [conversation("0b5c1e2a-4000-4000-8000-000000000001", P1)],
    messages: [
      message("0b5c1e2a-5000-4000-8000-000000000001", "0b5c1e2a-4000-4000-8000-000000000001", "2026-01-05T00:00:00.000Z"),
      message("0b5c1e2a-5000-4000-8000-000000000009", "missing-conversation", "2026-02-01T00:00:00.000Z"),
    ],
    comments: [comment("0b5c1e2a-6200-4000-8000-000000000001", P1, "2026-01-06T00:00:00.000Z")],
    uploads: [upload("0b5c1e2a-7000-4000-8000-000000000001", P1, "2026-01-07T00:00:00.000Z")],
    now: REFERENCE_NOW,
  };
}

describe("deriveTimelineCalendar", () => {
  it("buckets entries into active UTC days ordered newest-first", () => {
    const calendar = deriveTimelineCalendar(seeds());
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-07",
      "2026-01-06",
      "2026-01-05",
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
      "2026-01-01",
    ]);
    expect(calendar.total).toBe(calendar.days?.length);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_entries,
    );
    expect(calendar.newest_entry_at).toBe("2026-01-07T00:00:00.000Z");
  });

  it("zero-fills a day's per-kind breakdown over the canonical kinds", () => {
    const calendar = deriveTimelineCalendar(seeds());
    const kinds = calendar.by_kind?.map((bucket) => bucket.kind);
    expect(kinds).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_kind?.map((bucket) => bucket.kind)).toEqual(kinds);
    expect(jan2?.by_kind?.find((bucket) => bucket.kind === "asset")?.count).toBe(2);
    expect(jan2?.by_kind?.find((bucket) => bucket.kind === "job")?.count).toBe(0);
    const jan3 = calendar.days?.find((day) => day.date === "2026-01-03");
    expect(jan3?.count).toBe(2);
    expect(jan3?.by_kind?.find((bucket) => bucket.kind === "job")?.count).toBe(2);
  });

  it("keeps whole-scope by_kind in lockstep with the feed and excludes deleted/orphan entries", () => {
    const calendar = deriveTimelineCalendar(seeds());
    expect((calendar.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_entries,
    );
    const byKind = new Map((calendar.by_kind ?? []).map((bucket) => [bucket.kind, bucket.count]));
    // One deleted P1 asset and one orphan message are excluded throughout.
    expect(byKind.get("asset")).toBe(2);
    expect(byKind.get("message")).toBe(1);
  });

  it("bounds only the day page, leaving totals and by_kind untouched", () => {
    const full = deriveTimelineCalendar(seeds());
    const limited = deriveTimelineCalendar(seeds(), { limit: 2 });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_entries).toBe(full.total_entries);
    expect(limited.by_kind).toEqual(full.by_kind);
  });

  it("scopes to one project", () => {
    const calendar = deriveTimelineCalendar(seeds(), { projectId: P2 });
    expect(calendar.days).toEqual([
      {
        date: "2026-01-02",
        count: 1,
        by_kind: [
          { kind: "project", count: 0 },
          { kind: "asset", count: 1 },
          { kind: "job", count: 0 },
          { kind: "conversation", count: 0 },
          { kind: "message", count: 0 },
          { kind: "comment", count: 0 },
          { kind: "upload", count: 0 },
        ],
      },
      {
        date: "2026-01-01",
        count: 1,
        by_kind: [
          { kind: "project", count: 1 },
          { kind: "asset", count: 0 },
          { kind: "job", count: 0 },
          { kind: "conversation", count: 0 },
          { kind: "message", count: 0 },
          { kind: "comment", count: 0 },
          { kind: "upload", count: 0 },
        ],
      },
    ]);
    expect(calendar.total_entries).toBe(2);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const calendar = deriveTimelineCalendar(seeds(), { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_entries).toBe(0);
    expect(calendar.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(calendar.newest_entry_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateTimelineCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateTimelineCalendarArgs()).not.toThrow();
    expect(() => validateTimelineCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateTimelineCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for a malformed project id and out-of-range limits", () => {
    expect(() => validateTimelineCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateTimelineCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("timelineCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(timelineCalendarQueryParams()).toEqual({ project_id: undefined, limit: undefined });
    expect(timelineCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
