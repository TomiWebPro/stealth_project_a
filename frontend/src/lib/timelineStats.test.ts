import { describe, expect, it } from "vitest";

import type { Asset, Comment, Conversation, Job, Message, Project } from "./types";
import type { TimelineSeeds, TimelineUpload } from "./timeline";
import {
  deriveTimelineStats,
  timelineStatsQueryParams,
  validateTimelineStatsArgs,
} from "./timelineStats";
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
    assets: [
      asset("0b5c1e2a-2000-4000-8000-000000000001", P1, "2026-01-02T00:00:00.000Z"),
      asset("0b5c1e2a-2000-4000-8000-000000000002", P1, "2026-01-02T00:00:00.000Z", "deleted"),
      asset("0b5c1e2a-2000-4000-8000-000000000003", P2, "2026-01-02T00:00:00.000Z"),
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

describe("deriveTimelineStats", () => {
  it("derives a populated snapshot that agrees with the feed derivation", () => {
    const stats = deriveTimelineStats(seeds());
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.total_entries).toBeGreaterThan(0);
    expect(stats.by_kind?.map((entry) => entry.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    expect((stats.by_kind ?? []).reduce((sum, entry) => sum + entry.count, 0)).toBe(
      stats.total_entries,
    );
    expect((stats.by_project ?? []).reduce((sum, entry) => sum + entry.entries, 0)).toBe(
      stats.total_entries,
    );
    expect(stats.total_projects).toBe((stats.by_project ?? []).length);
  });

  it("sorts by_project by descending entries then project id", () => {
    const stats = deriveTimelineStats(seeds());
    const counts = (stats.by_project ?? []).map((entry) => entry.entries);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(stats.by_project?.[0]?.project_id).toBe(P1);
  });

  it("takes the newest entry recency and excludes deleted assets / orphan messages", () => {
    const stats = deriveTimelineStats(seeds());
    expect(stats.newest_entry_at).toBe("2026-01-07T00:00:00.000Z");
    // The deleted P1 asset and the orphan message are excluded; the two live
    // assets (P1 + P2) and the one real message remain.
    const byKind = new Map((stats.by_kind ?? []).map((entry) => [entry.kind, entry.count]));
    expect(byKind.get("asset")).toBe(2);
    expect(byKind.get("message")).toBe(1);
  });

  it("scopes to one project with counts never bounded by the page", () => {
    const stats = deriveTimelineStats(seeds(), { projectId: P2 });
    expect(stats.by_project).toEqual([{ project_id: P2, entries: 2 }]);
    expect(stats.total_projects).toBe(1);
    expect(stats.total_entries).toBe(2);
    const byKind = new Map((stats.by_kind ?? []).map((entry) => [entry.kind, entry.count]));
    expect(byKind.get("project")).toBe(1);
    expect(byKind.get("asset")).toBe(1);
    expect(byKind.get("job")).toBe(0);
  });

  it("yields a zero-filled snapshot for a quiet scope", () => {
    const stats = deriveTimelineStats(seeds(), { projectId: QUIET });
    expect(stats.total_entries).toBe(0);
    expect(stats.total_projects).toBe(0);
    expect(stats.by_project).toEqual([]);
    expect(stats.by_kind?.every((entry) => entry.count === 0)).toBe(true);
    expect(stats.newest_entry_at).toBeNull();
  });
});

describe("validateTimelineStatsArgs", () => {
  it("accepts valid and omitted project scopes", () => {
    expect(() => validateTimelineStatsArgs()).not.toThrow();
    expect(() => validateTimelineStatsArgs({ projectId: P1 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for a malformed project id", () => {
    expect(() => validateTimelineStatsArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });
});

describe("timelineStatsQueryParams", () => {
  it("maps the project scope onto the live request query string", () => {
    expect(timelineStatsQueryParams()).toEqual({ project_id: undefined });
    expect(timelineStatsQueryParams({ projectId: P1 })).toEqual({ project_id: P1 });
  });
});
