import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveCollaborationFeed } from "./collaborationFeed";
import { buildCollaborationSignalKey, deriveCollaborationOverview } from "./collaborationOverview";
import { deriveCollaborationStats } from "./collaborationStats";
import { COMMENTS, PRESENCE, PROJECTS, REFERENCE_NOW } from "./mock/data";
import type { CollaborationSignal } from "./types";
import {
  DEFAULT_WORKSPACE_COLLABORATION_BOARD_LIMIT,
  deriveWorkspaceCollaboration,
  validateWorkspaceCollaborationBoardArgs,
  workspaceCollaborationBoardQueryParams,
} from "./workspaceCollaboration";
import type {
  WorkspaceCollaborationBoardSeeds,
  WorkspaceCollaborationBoardOptions,
} from "./workspaceCollaboration";

const PROJECT_ID = PROJECTS[0]?.id ?? "";
const UNKNOWN_PROJECT = "0b5c1e2a-1000-4000-8000-000000000099";

function seeds(overrides: Partial<WorkspaceCollaborationBoardSeeds> = {}): WorkspaceCollaborationBoardSeeds {
  return {
    presences: PRESENCE,
    comments: COMMENTS,
    projects: PROJECTS,
    now: REFERENCE_NOW,
    ...overrides,
  };
}

describe("deriveWorkspaceCollaboration", () => {
  it("pages signals newest-first with a whole-scope total", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source, { limit: Number.MAX_SAFE_INTEGER });
    const feed = deriveCollaborationFeed(
      source.presences,
      source.comments,
      source.projects,
      source.now,
      { limit: Number.MAX_SAFE_INTEGER },
    );
    expect(board.total).toBe(feed.total);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.signals ?? []).map((row) => [row.signal, row.signal_id])).toEqual(
      (feed.items ?? []).map((row) => [row.signal, row.signal_id]),
    );
  });

  it("reuses the canonical single-signal overview counts so a row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source);
    const row = board.signals?.[0];
    expect(row).toBeDefined();
    const overview = deriveCollaborationOverview(
      buildCollaborationSignalKey(row?.signal ?? "presence", row?.project_id ?? "", row?.signal_id ?? ""),
      source,
      { recentLimit: 0 },
    );
    expect(row?.counts).toEqual(overview.counts);
    expect(row).not.toHaveProperty("recent_signals");
    expect(row).not.toHaveProperty("generated_at");
  });

  it("reuses the canonical collaboration-stats breakdown unmodified", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source);
    expect(board.by_state).toEqual(
      deriveCollaborationStats(source.presences, source.comments, source.now).by_state,
    );
  });

  it("bounds only the page: total and breakdown describe the whole scope", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source, { limit: 1 });
    expect(board.signals).toHaveLength(1);
    expect(board.total).toBe(
      deriveCollaborationFeed(source.presences, source.comments, source.projects, source.now, {
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_state).toEqual(
      deriveCollaborationStats(source.presences, source.comments, source.now).by_state,
    );
  });

  it("narrows rows and total for a signal scope while by_state stays whole-scope", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source, { signal: "comment" });
    expect((board.signals ?? []).every((row) => row.signal === "comment")).toBe(true);
    expect(board.total).toBe(
      deriveCollaborationFeed(source.presences, source.comments, source.projects, source.now, {
        signal: "comment",
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_state).toEqual(
      deriveCollaborationStats(source.presences, source.comments, source.now).by_state,
    );
  });

  it("narrows rows, total and breakdown together for a project scope", () => {
    const source = seeds();
    const board = deriveWorkspaceCollaboration(source, { projectId: PROJECT_ID });
    expect((board.signals ?? []).every((row) => row.project_id === PROJECT_ID)).toBe(true);
    expect(board.total).toBe(
      deriveCollaborationFeed(source.presences, source.comments, source.projects, source.now, {
        projectId: PROJECT_ID,
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_state).toEqual(
      deriveCollaborationStats(source.presences, source.comments, source.now, {
        projectId: PROJECT_ID,
      }).by_state,
    );
  });

  it("returns a zero-filled board for an unknown-but-valid project (never a 404 here)", () => {
    const board = deriveWorkspaceCollaboration(seeds(), { projectId: UNKNOWN_PROJECT });
    expect(board.signals).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_state).toEqual([
      { state: "online", count: 0 },
      { state: "away", count: 0 },
      { state: "offline", count: 0 },
    ]);
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspaceCollaboration(
      seeds({ presences: [], comments: [], projects: [] }),
    );
    expect(board.signals).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_state).toEqual([
      { state: "online", count: 0 },
      { state: "away", count: 0 },
      { state: "offline", count: 0 },
    ]);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_COLLABORATION_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceCollaborationBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceCollaborationBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceCollaborationBoardArgs({
        projectId: PROJECT_ID,
        signal: "presence",
        limit: 100,
      }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { signal: "bogus" as CollaborationSignal },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() =>
      validateWorkspaceCollaborationBoardArgs(bad as WorkspaceCollaborationBoardOptions),
    ).toThrowError(ApiError);
    try {
      validateWorkspaceCollaborationBoardArgs(bad as WorkspaceCollaborationBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceCollaborationBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceCollaborationBoardQueryParams()).toEqual({
      project_id: undefined,
      signal: undefined,
      limit: undefined,
    });
    expect(
      workspaceCollaborationBoardQueryParams({
        projectId: PROJECT_ID,
        signal: "comment",
        limit: 5,
      }),
    ).toEqual({ project_id: PROJECT_ID, signal: "comment", limit: 5 });
  });
});
