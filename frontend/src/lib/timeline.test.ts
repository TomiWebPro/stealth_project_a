import { describe, expect, it } from "vitest";

import type { Asset, Comment, Conversation, Job, Message, Project } from "./types";
import {
  deriveTimeline,
  timelineQueryParams,
  validateTimelineArgs,
  type TimelineOptions,
  type TimelineSeeds,
  type TimelineUpload,
} from "./timeline";
import { REFERENCE_NOW } from "./mock/data";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    name,
    description: `About ${name}`,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function asset(id: string, overrides: Partial<Asset> = {}): Asset {
  return {
    id,
    project_id: P1,
    type: "image",
    name: "concept.png",
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    version: 2,
    created_at: "2026-01-02T00:00:00.000Z",
    updated_at: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

function job(id: string, status: Job["status"], overrides: Partial<Job> = {}): Job {
  return {
    id,
    project_id: P1,
    operation_id: "dataset-prep",
    schema_version: "v1",
    status,
    attempt: 3,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-03T00:00:00.000Z",
    ...overrides,
  };
}

function conversation(id: string, overrides: Partial<Conversation> = {}): Conversation {
  return {
    id,
    project_id: P1,
    title: "Sequence plan",
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-04T00:00:00.000Z",
    updated_at: "2026-01-04T00:00:00.000Z",
    message_count: 2,
    ...overrides,
  };
}

function message(id: string, conversationId: string, body: string): Message {
  return {
    id,
    conversation_id: conversationId,
    role: "user",
    content: body,
    created_at: "2026-01-05T00:00:00.000Z",
  };
}

function comment(id: string, body: string): Comment {
  return {
    id,
    project_id: P1,
    author_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    body,
    created_at: "2026-01-06T00:00:00.000Z",
  };
}

function upload(id: string, status: string): TimelineUpload {
  return {
    upload_id: id,
    project_id: P1,
    filename: "plate.png",
    status,
    created_at: "2026-01-07T00:00:00.000Z",
  };
}

function seeds(overrides: Partial<TimelineSeeds> = {}): TimelineSeeds {
  return {
    projects: [project(P1, "Moonshot"), project(P2, "Brand")],
    assets: [asset("0b5c1e2a-2000-4000-8000-000000000001")],
    jobs: [job("0b5c1e2a-3000-4000-8000-000000000001", "failed")],
    conversations: [conversation("0b5c1e2a-4000-4000-8000-000000000001")],
    messages: [message("0b5c1e2a-5000-4000-8000-000000000001", "0b5c1e2a-4000-4000-8000-000000000001", "Plan the shot")],
    comments: [comment("0b5c1e2a-6200-4000-8000-000000000001", "Approved")],
    uploads: [upload("0b5c1e2a-7000-4000-8000-000000000001", "complete")],
    now: REFERENCE_NOW,
    ...overrides,
  };
}

const CANONICAL_KINDS = [
  "project",
  "asset",
  "job",
  "conversation",
  "message",
  "comment",
  "upload",
];

describe("deriveTimeline", () => {
  it("derives a populated newest-first timeline with a whole-scope total and zero-filled by_kind", () => {
    const timeline = deriveTimeline(seeds());
    expect((timeline.items ?? []).length).toBeGreaterThan(0);
    expect(timeline.total).toBe((timeline.items ?? []).length);
    expect(timeline.generated_at).toBe(REFERENCE_NOW);

    const sortKeys = (timeline.items ?? []).map(
      (entry) => `${entry.occurred_at}|${entry.kind}|${entry.id}`,
    );
    expect(sortKeys).toEqual([...sortKeys].sort().reverse());

    expect(timeline.by_kind?.map((entry) => entry.kind)).toEqual(CANONICAL_KINDS);
    expect((timeline.by_kind ?? []).reduce((sum, entry) => sum + entry.count, 0)).toBe(
      timeline.total,
    );
  });

  it("pages by limit without changing the total or breakdown", () => {
    const all = deriveTimeline(seeds());
    const page = deriveTimeline(seeds(), { limit: 2 });
    expect(page.items).toHaveLength(2);
    expect(page.total).toBe(all.total);
    expect(page.by_kind).toEqual(all.by_kind);
  });

  it("projects every canonical kind with the authoritative label, detail and tone", () => {
    const timeline = deriveTimeline(
      seeds({
        projects: [project(P1, "Moonshot")],
        assets: [asset("0b5c1e2a-2000-4000-8000-000000000001", { status: "processing" })],
        jobs: [job("0b5c1e2a-3000-4000-8000-000000000001", "succeeded")],
        conversations: [conversation("0b5c1e2a-4000-4000-8000-000000000001")],
        messages: [
          message("0b5c1e2a-5000-4000-8000-000000000001", "0b5c1e2a-4000-4000-8000-000000000001", "  Plan   the  shot "),
        ],
        comments: [comment("0b5c1e2a-6200-4000-8000-000000000001", "  Approved   now  ")],
        uploads: [upload("0b5c1e2a-7000-4000-8000-000000000001", "pending")],
      }),
    );

    const byKind = new Map((timeline.items ?? []).map((entry) => [entry.kind, entry]));
    expect(byKind.get("project")).toMatchObject({
      id: P1,
      project_id: P1,
      label: "Moonshot",
      detail: "About Moonshot",
      tone: "info",
    });
    expect(byKind.get("asset")).toMatchObject({
      label: "concept.png",
      detail: "image · v2",
      tone: "accent",
    });
    expect(byKind.get("job")).toMatchObject({
      label: "dataset-prep",
      detail: "attempt 3",
      tone: "success",
    });
    expect(byKind.get("conversation")).toMatchObject({
      label: "Sequence plan",
      detail: "2 messages",
      tone: "info",
    });
    expect(byKind.get("message")).toMatchObject({
      label: "user message",
      detail: "Plan the shot",
      tone: "neutral",
    });
    expect(byKind.get("comment")).toMatchObject({
      label: "Comment",
      detail: "Approved now",
      tone: "neutral",
    });
    expect(byKind.get("upload")).toMatchObject({
      label: "plate.png",
      detail: "pending",
      tone: "warning",
    });
  });

  it("excludes soft-deleted assets and orphan messages", () => {
    const timeline = deriveTimeline(
      seeds({
        projects: [],
        assets: [asset("0b5c1e2a-2000-4000-8000-000000000001", { status: "deleted" })],
        jobs: [],
        conversations: [],
        messages: [message("0b5c1e2a-5000-4000-8000-000000000009", "missing-conversation", "orphan")],
        comments: [],
        uploads: [],
      }),
    );
    expect(timeline.items).toEqual([]);
    expect(timeline.total).toBe(0);
    expect(timeline.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("scopes to one project and yields a zero-filled timeline for a quiet project", () => {
    const scoped = deriveTimeline(seeds(), { projectId: P2 });
    expect((scoped.items ?? []).length).toBeGreaterThan(0);
    expect((scoped.items ?? []).every((entry) => entry.project_id === P2)).toBe(true);

    const quiet = deriveTimeline(seeds(), { projectId: "0b5c1e2a-1000-4000-8000-000000000009" });
    expect(quiet.items).toEqual([]);
    expect(quiet.total).toBe(0);
    expect(quiet.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("filters by kind with a zero-filled breakdown for every other kind", () => {
    const jobs = deriveTimeline(seeds(), { kind: "job" });
    expect((jobs.items ?? []).length).toBeGreaterThan(0);
    expect((jobs.items ?? []).every((entry) => entry.kind === "job")).toBe(true);
    const counts = new Map((jobs.by_kind ?? []).map((entry) => [entry.kind, entry.count]));
    expect(counts.get("job")).toBe(jobs.total);
    expect(counts.get("asset")).toBe(0);
  });

  it("normalises whitespace and truncates long previews with an ellipsis", () => {
    const long = `${"word ".repeat(60).trim()}`;
    const timeline = deriveTimeline(seeds({ comments: [comment("0b5c1e2a-6200-4000-8000-000000000001", `\n  ${long}  `)] }));
    const detail = (timeline.items ?? []).find((entry) => entry.kind === "comment")?.detail ?? "";
    expect(detail).toHaveLength(161);
    expect(detail.endsWith("…")).toBe(true);
    expect(detail).not.toMatch(/\s{2,}/);
  });
});

describe("validateTimelineArgs", () => {
  it("accepts valid and omitted filters", () => {
    const options: TimelineOptions = { projectId: P1, kind: "job", limit: 100 };
    expect(() => validateTimelineArgs()).not.toThrow();
    expect(() => validateTimelineArgs(options)).not.toThrow();
  });

  it("mirrors the router's 422 validation for invalid filters", () => {
    expect(() => validateTimelineArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateTimelineArgs({ kind: "bogus" as never })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateTimelineArgs({ limit: 0 })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateTimelineArgs({ limit: 101 })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
  });
});

describe("timelineQueryParams", () => {
  it("maps filters onto the live request query string", () => {
    expect(timelineQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(timelineQueryParams({ projectId: P1, kind: "asset", limit: 5 })).toEqual({
      project_id: P1,
      kind: "asset",
      limit: 5,
    });
  });
});
