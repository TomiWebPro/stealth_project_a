import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveSearchFeed } from "./searchFeed";
import { deriveSearchOverview } from "./searchOverview";
import { deriveSearchStats } from "./searchStats";
import { ASSETS, CONVERSATIONS, PROJECTS, REFERENCE_NOW } from "./mock/data";
import type { SearchResultKind } from "./types";
import {
  DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT,
  deriveWorkspaceSearch,
  validateWorkspaceSearchBoardArgs,
  workspaceSearchBoardQueryParams,
} from "./workspaceSearch";
import type { WorkspaceSearchBoardSeeds, WorkspaceSearchBoardOptions } from "./workspaceSearch";

const PROJECT_ID = PROJECTS[0]?.id ?? "";
const UNKNOWN_PROJECT = "0b5c1e2a-1000-4000-8000-000000000099";

function seeds(overrides: Partial<WorkspaceSearchBoardSeeds> = {}): WorkspaceSearchBoardSeeds {
  return {
    projects: PROJECTS,
    assets: ASSETS,
    conversations: CONVERSATIONS,
    now: REFERENCE_NOW,
    ...overrides,
  };
}

describe("deriveWorkspaceSearch", () => {
  it("pages documents newest-first with a whole-scope total", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source, { limit: Number.MAX_SAFE_INTEGER });
    const feed = deriveSearchFeed(
      source.projects,
      source.assets,
      source.conversations,
      source.now,
      { limit: Number.MAX_SAFE_INTEGER },
    );
    expect(board.total).toBe(feed.total);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect((board.documents ?? []).map((row) => [row.kind, row.id])).toEqual(
      (feed.items ?? []).map((row) => [row.kind, row.id]),
    );
  });

  it("reuses the canonical single-document overview counts so a row cannot drift", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source);
    const row = board.documents?.[0];
    expect(row).toBeDefined();
    const overview = deriveSearchOverview(row?.kind ?? "project", row?.id ?? "", source, {
      recentLimit: 0,
    });
    expect(row?.counts).toEqual(overview.counts);
    expect(row).not.toHaveProperty("recent_documents");
    expect(row).not.toHaveProperty("generated_at");
  });

  it("reuses the canonical search-stats breakdown unmodified", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source);
    expect(board.by_kind).toEqual(
      deriveSearchStats(source.projects, source.assets, source.conversations, source.now).by_kind,
    );
  });

  it("bounds only the page: total and breakdown describe the whole scope", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source, { limit: 1 });
    expect(board.documents).toHaveLength(1);
    expect(board.total).toBe(
      deriveSearchFeed(source.projects, source.assets, source.conversations, source.now, {
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_kind).toEqual(
      deriveSearchStats(source.projects, source.assets, source.conversations, source.now).by_kind,
    );
  });

  it("narrows rows and total for a kind scope while by_kind stays whole-scope", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source, { kind: "asset" });
    expect((board.documents ?? []).every((row) => row.kind === "asset")).toBe(true);
    expect(board.total).toBe(
      deriveSearchFeed(source.projects, source.assets, source.conversations, source.now, {
        kind: "asset",
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_kind).toEqual(
      deriveSearchStats(source.projects, source.assets, source.conversations, source.now).by_kind,
    );
  });

  it("narrows rows, total and breakdown together for a project scope", () => {
    const source = seeds();
    const board = deriveWorkspaceSearch(source, { projectId: PROJECT_ID });
    expect((board.documents ?? []).every((row) => row.project_id === PROJECT_ID)).toBe(true);
    expect(board.total).toBe(
      deriveSearchFeed(source.projects, source.assets, source.conversations, source.now, {
        projectId: PROJECT_ID,
        limit: Number.MAX_SAFE_INTEGER,
      }).total,
    );
    expect(board.by_kind).toEqual(
      deriveSearchStats(source.projects, source.assets, source.conversations, source.now, {
        projectId: PROJECT_ID,
      }).by_kind,
    );
  });

  it("returns a zero-filled board for an unknown-but-valid project (never a 404 here)", () => {
    const board = deriveWorkspaceSearch(seeds(), { projectId: UNKNOWN_PROJECT });
    expect(board.documents).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.generated_at).toBe(REFERENCE_NOW);
    expect(board.by_kind).toEqual([
      { kind: "project", count: 0 },
      { kind: "asset", count: 0 },
      { kind: "conversation", count: 0 },
    ]);
  });

  it("returns a zero-filled board for empty stores", () => {
    const board = deriveWorkspaceSearch(seeds({ projects: [], assets: [], conversations: [] }));
    expect(board.documents).toEqual([]);
    expect(board.total).toBe(0);
    expect(board.by_kind).toEqual([
      { kind: "project", count: 0 },
      { kind: "asset", count: 0 },
      { kind: "conversation", count: 0 },
    ]);
  });

  it("uses a default page limit of 20", () => {
    expect(DEFAULT_WORKSPACE_SEARCH_BOARD_LIMIT).toBe(20);
  });
});

describe("validateWorkspaceSearchBoardArgs", () => {
  it("accepts no options and a fully populated valid option set", () => {
    expect(() => validateWorkspaceSearchBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceSearchBoardArgs({ projectId: PROJECT_ID, kind: "asset", limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    { projectId: "not-a-uuid" },
    { kind: "bogus" as SearchResultKind },
    { limit: 0 },
    { limit: 101 },
    { limit: 1.5 },
  ])("rejects an invalid option with a normalized 422 envelope (%o)", (bad) => {
    expect(() => validateWorkspaceSearchBoardArgs(bad as WorkspaceSearchBoardOptions)).toThrowError(
      ApiError,
    );
    try {
      validateWorkspaceSearchBoardArgs(bad as WorkspaceSearchBoardOptions);
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });
});

describe("workspaceSearchBoardQueryParams", () => {
  it("maps only the supplied scope and page into query-string values", () => {
    expect(workspaceSearchBoardQueryParams()).toEqual({
      project_id: undefined,
      kind: undefined,
      limit: undefined,
    });
    expect(
      workspaceSearchBoardQueryParams({ projectId: PROJECT_ID, kind: "conversation", limit: 5 }),
    ).toEqual({ project_id: PROJECT_ID, kind: "conversation", limit: 5 });
  });
});
