import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { REFERENCE_NOW } from "./mock/data";
import { deriveTimeline } from "./timeline";
import { buildTimelineEntryKey, deriveTimelineOverview } from "./timelineOverview";
import { deriveTimelineStats } from "./timelineStats";
import type { Asset, Job, Project } from "./types";
import type { TimelineKind } from "./types";
import {
  DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT,
  deriveWorkspaceTimeline,
  validateWorkspaceTimelineBoardArgs,
  workspaceTimelineBoardQueryParams,
} from "./workspaceTimeline";
import type {
  WorkspaceTimelineBoardOptions,
  WorkspaceTimelineBoardSeeds,
} from "./workspaceTimeline";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const UNKNOWN_PROJECT = "0b5c1e2a-1000-4000-8000-000000000099";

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

function asset(id: string, name: string, createdAt: string): Asset {
  return {
    id,
    project_id: P1,
    type: "image",
    name,
    creator_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    storage: { key: `Output/${id}`, size_bytes: 1, content_type: "image/png" },
    version: 1,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

function job(id: string, createdAt: string): Job {
  return {
    id,
    project_id: P1,
    operation_id: "dataset-prep",
    schema_version: "v1",
    status: "running",
    attempt: 1,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: createdAt,
  };
}

function seeds(overrides: Partial<WorkspaceTimelineBoardSeeds> = {}): WorkspaceTimelineBoardSeeds {
  return {
    projects: [project(P1, "Moonshot")],
    assets: [
      asset("0b5c1e2a-2000-4000-8000-000000000001", "Concept", "2026-01-02T00:00:00.000Z"),
      asset("0b5c1e2a-2000-4000-8000-000000000002", "Frame", "2026-01-04T00:00:00.000Z"),
    ],
    jobs: [job("0b5c1e2a-4000-4000-8000-000000000001", "2026-01-03T00:00:00.000Z")],
    conversations: [],
    messages: [],
    comments: [],
    uploads: [],
    now: REFERENCE_NOW,
    ...overrides,
  };
}

const ALL = Number.MAX_SAFE_INTEGER;

describe("deriveWorkspaceTimeline", () => {
  it("pages entries newest-first with a whole-scope total", () => {
    const source = seeds();
    const board = deriveWorkspaceTimeline(source, { limit: ALL });
    const feed = deriveTimeline(source, { limit: ALL });
    expect(board.total).toBe(feed.total);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.entries ?? []).map((row) => [row.kind, row.entry_id])).toEqual(
      (feed.items ?? []).map((row) => [row.kind, row.id]),
    );
  });

  it("reuses the canonical single-entry overview context and counts so a row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceTimeline(source);
    const row = board.entries?.[0];
    expect(row).toBeDefined();
    const overview = deriveTimelineOverview(
      buildTimelineEntryKey(row?.kind ?? "project", row?.entry_id ?? ""),
      source,
      { recentLimit: 0 },
    );
    expect(row?.project_name).toBe(overview.project_name);
    expect(row?.counts).toEqual(overview.counts);
    expect(row).not.toHaveProperty("recent_entries");
    expect(row).not.toHaveProperty("generated_at");
  });

  it("reuses the canonical timeline-stats breakdown unmodified", () => {
    const source = seeds();
    const board = deriveWorkspaceTimeline(source);
    expect(board.by_kind).toEqual(deriveTimelineStats(source).by_kind);
  });

  it("bounds only the page: total and breakdown describe the whole scope", () => {
    const source = seeds();
    const board = deriveWorkspaceTimeline(source, { limit: 1 });
    expect(board.entries).toHaveLength(1);
    expect(board.total).toBe(deriveTimeline(source, { limit: ALL }).total);
    expect(board.by_kind).toEqual(deriveTimelineStats(source).by_kind);
  });

  it("narrows rows and total for a kind scope while by_kind stays whole-scope", () => {
    const source = seeds();
    const board = deriveWorkspaceTimeline(source, { kind: "asset" });
    expect((board.entries ?? []).every((row) => row.kind === "asset")).toBe(true);
    expect(board.total).toBe(deriveTimeline(source, { kind: "asset", limit: ALL }).total);
    expect(board.by_kind).toEqual(deriveTimelineStats(source).by_kind);
  });

  it("narrows rows, total and breakdown together for a project scope", () => {
    const source = seeds({ projects: [project(P1, "Moonshot"), project(UNKNOWN_PROJECT, "Quiet")] });
    const board = deriveWorkspaceTimeline(source, { projectId: P1 });
    expect((board.entries ?? []).every((row) => row.project_id === P1)).toBe(true);
    expect(board.total).toBe(deriveTimeline(source, { projectId: P1, limit: ALL }).total);
    expect(board.by_kind).toEqual(deriveTimelineStats(source, { projectId: P1 }).by_kind);
  });

  it("returns a zero-filled board for an unknown-but-valid project (never a 404 here)", () => {
    const board = deriveWorkspaceTimeline(seeds(), { projectId: UNKNOWN_PROJECT });
    expect(board.entries).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspaceTimeline(
      seeds({ projects: [], assets: [], jobs: [], conversations: [], messages: [], comments: [], uploads: [] }),
    );
    expect(board.entries).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("uses a default page limit of 50", () => {
    expect(DEFAULT_WORKSPACE_TIMELINE_BOARD_LIMIT).toBe(50);
  });
});

describe("validateWorkspaceTimelineBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceTimelineBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceTimelineBoardArgs({ projectId: P1, kind: "job", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { kind: "bogus" as TimelineKind },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceTimelineBoardArgs(bad as WorkspaceTimelineBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceTimelineBoardArgs(bad as WorkspaceTimelineBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceTimelineBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceTimelineBoardQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(workspaceTimelineBoardQueryParams({ projectId: P1, kind: "asset", limit: 5 })).toEqual({
      project_id: P1,
      kind: "asset",
      limit: 5,
    });
  });
});
