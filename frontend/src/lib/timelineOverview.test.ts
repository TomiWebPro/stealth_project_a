import { describe, expect, it } from "vitest";

import type { Asset, Comment, Conversation, Job, Message, Project } from "./types";
import type { TimelineSeeds, TimelineUpload } from "./timeline";
import {
  ALL_TIMELINE_ENTRIES,
  buildTimelineEntryKey,
  deriveTimelineOverview,
  timelineOverviewQueryParams,
  validateTimelineOverviewArgs,
} from "./timelineOverview";
import { REFERENCE_NOW } from "./mock/data";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const MISSING = "0b5c1e2a-1000-4000-8000-000000000009";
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
    assets: [
      asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-01-02T00:00:00.000Z"),
      asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-01-02T00:00:00.000Z", "deleted"),
      asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-01-02T00:00:00.000Z"),
      // An entry whose project is absent from the project store exercises the
      // stable "Unknown project" fallback.
      asset("0b5c1e2a-2000-4000-8000-000000000004", MISSING, "2026-01-02T00:00:00.000Z"),
    ],
    jobs: [job("0b5c1e2a-3000-4000-8000-000000000001", P1, "2026-01-03T00:00:00.000Z")],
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

describe("buildTimelineEntryKey", () => {
  it("joins a kind and id with a colon", () => {
    expect(buildTimelineEntryKey("project", P1)).toEqual(`project:${P1}`);
  });
});

describe("deriveTimelineOverview", () => {
  it("projects one feed entry with joined context and stats-shared counts", () => {
    const key = buildTimelineEntryKey("job", "0b5c1e2a-3000-4000-8000-000000000001");
    const overview = deriveTimelineOverview(key, seeds());

    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.entry_key).toBe(key);
    expect(overview.kind).toBe("job");
    expect(overview.entry_id).toBe("0b5c1e2a-3000-4000-8000-000000000001");
    expect(overview.project_id).toBe(P1);
    expect(overview.project_name).toBe("Moonshot");
    expect(overview.label).toBe("dataset-prep");
    expect(overview.counts.workspace_entries).toBeGreaterThanOrEqual(
      overview.counts.project_entries,
    );
    // Counts are scoped to the entry's project but never bounded by the page.
    expect(overview.counts.project_entries).toBe(7);
    expect(overview.counts.project_entries).toBeGreaterThan(overview.recent_entries?.length ?? 0);
    expect(overview.counts.by_kind?.map((row) => row.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    expect((overview.counts.by_kind ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview.counts.project_entries,
    );
  });

  it("bounds the newest-first sibling page and keeps counts unbounded", () => {
    const key = buildTimelineEntryKey("project", P1);
    const limited = deriveTimelineOverview(key, seeds(), { recentLimit: 1 });
    expect(limited.recent_entries).toHaveLength(1);
    expect(limited.recent_entries?.[0]?.occurred_at).toBe("2026-01-07T00:00:00.000Z");

    const full = deriveTimelineOverview(key, seeds(), { recentLimit: ALL_TIMELINE_ENTRIES });
    expect(full.counts.project_entries).toBe(full.recent_entries?.length);
    expect(full.counts.project_kinds).toBe(new Set(full.recent_entries?.map((row) => row.kind)).size);
  });

  it("sorts siblings by (occurred_at, kind, id) newest-first", () => {
    const key = buildTimelineEntryKey("project", P1);
    const entries = deriveTimelineOverview(key, seeds(), {
      recentLimit: ALL_TIMELINE_ENTRIES,
    }).recent_entries;
    const order = [...(entries ?? [])].sort(
      (a, b) =>
        b.occurred_at.localeCompare(a.occurred_at) ||
        b.kind.localeCompare(a.kind) ||
        b.id.localeCompare(a.id),
    );
    expect(entries).toEqual(order);
  });

  it("falls back to an unknown project name and excludes deleted/orphan entries", () => {
    const key = buildTimelineEntryKey("asset", "0b5c1e2a-2000-4000-8000-000000000004");
    const overview = deriveTimelineOverview(key, seeds());
    expect(overview.project_name).toBe("Unknown project");
    expect(overview.counts.project_entries).toBe(1);

    // A soft-deleted asset is excluded from the canonical feed, so its key is
    // well-formed but has no live entry (404-to-undefined).
    expect(() =>
      deriveTimelineOverview(
        buildTimelineEntryKey("asset", "0b5c1e2a-2000-4000-8000-000000000002"),
        seeds(),
      ),
    ).toThrowError(expect.objectContaining({ status: 404, code: "timeline_entry_not_found" }));
  });

  it("throws a normalized 404 for a well-formed key with no live entry", () => {
    expect(() =>
      deriveTimelineOverview(buildTimelineEntryKey("project", MISSING), seeds()),
    ).toThrowError(expect.objectContaining({ status: 404, code: "timeline_entry_not_found" }));
    // A kind/id mismatch is still an unknown entry, even when the id exists.
    expect(() =>
      deriveTimelineOverview(buildTimelineEntryKey("message", P1), seeds()),
    ).toThrowError(expect.objectContaining({ status: 404, code: "timeline_entry_not_found" }));
  });
});

describe("validateTimelineOverviewArgs", () => {
  it("accepts valid composite keys and page bounds", () => {
    expect(() =>
      validateTimelineOverviewArgs(buildTimelineEntryKey("project", P1)),
    ).not.toThrow();
    expect(() =>
      validateTimelineOverviewArgs(buildTimelineEntryKey("upload", P1), { recentLimit: 50 }),
    ).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed keys and limits", () => {
    for (const key of ["not-a-key", "bogus:" + P1, "project:not-a-uuid", "job:" + P1 + ":extra"]) {
      expect(() => validateTimelineOverviewArgs(key)).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
    expect(() =>
      validateTimelineOverviewArgs(buildTimelineEntryKey("project", P1), { recentLimit: 0 }),
    ).toThrowError(expect.objectContaining({ status: 422, code: "validation_error" }));
    expect(() =>
      validateTimelineOverviewArgs(buildTimelineEntryKey("project", P1), { recentLimit: 51 }),
    ).toThrowError(expect.objectContaining({ status: 422, code: "validation_error" }));
  });
});

describe("timelineOverviewQueryParams", () => {
  it("maps the page bound onto the live request query string", () => {
    expect(timelineOverviewQueryParams()).toEqual({ recent_limit: undefined });
    expect(timelineOverviewQueryParams({ recentLimit: 3 })).toEqual({ recent_limit: 3 });
  });
});
