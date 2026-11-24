import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import { deriveCommentOverview } from "./commentOverview";
import { COMMENT_REFERENCES } from "./commentStats";
import type { Comment, Project } from "./types";
import {
  DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT,
  deriveWorkspaceCommentBoard,
  validateWorkspaceCommentBoardArgs,
  workspaceCommentBoardQueryParams,
} from "./workspaceComments";
import type { WorkspaceCommentBoardSeeds } from "./workspaceComments";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN_PROJECT = "00000000-0000-4000-8000-000000000000";
const C1 = "0b5c1e2a-6200-4000-8000-000000000001";
const C2 = "0b5c1e2a-6200-4000-8000-000000000002";
const C3 = "0b5c1e2a-6200-4000-8000-000000000003";
const C4 = "0b5c1e2a-6200-4000-8000-000000000004";
const C5 = "0b5c1e2a-6200-4000-8000-000000000005";

function at(minutesAgo: number): string {
  return new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString();
}

function project(id: string, name: string): Project {
  return {
    id,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    name,
    created_by: "creator",
    created_at: at(60),
    updated_at: at(60),
  };
}

function comment(
  id: string,
  projectId: string,
  assetId: string | null,
  minutesAgo: number,
  overrides: Partial<Comment> = {},
): Comment {
  return {
    id,
    project_id: projectId,
    asset_id: assetId,
    author_id: "0b5c1e2a-0000-4000-8000-0000000000aa",
    body: `Comment ${id.slice(-1)}`,
    created_at: at(minutesAgo),
    ...overrides,
  };
}

function seeds(overrides: Partial<WorkspaceCommentBoardSeeds> = {}): WorkspaceCommentBoardSeeds {
  return {
    projects: [project(P1, "Film"), project(P2, "Archive")],
    comments: [
      comment(C1, P1, "0b5c1e2a-2000-4000-8000-000000000011", 60),
      comment(C2, P1, null, 40),
      comment(C3, P2, "0b5c1e2a-2000-4000-8000-000000000012", 20),
      comment(C4, P1, null, 10),
      // project not in the store -> joined "Unknown project" fallback.
      comment(C5, UNKNOWN_PROJECT, null, 5),
    ],
    now: NOW,
    ...overrides,
  };
}

const boardSeeds = seeds();

describe("deriveWorkspaceCommentBoard", () => {
  it("pages comments newest-first with whole-scope totals and zero-filled reference buckets", () => {
    const result = deriveWorkspaceCommentBoard(seeds());
    expect(result.total).toBe(5);
    expect(result.comments?.map((row) => row.comment_id)).toEqual([C5, C4, C3, C2, C1]);
    expect(result.generated_at).toBe(NOW);
    expect(result.by_reference).toEqual([
      { reference: "asset", count: 2 },
      { reference: "project", count: 3 },
    ]);
  });

  it("breaks equal created_at ties by descending comment id for deterministic ordering", () => {
    const sameTime = at(10);
    const result = deriveWorkspaceCommentBoard(
      seeds({
        comments: [
          comment(C1, P1, null, 10, { created_at: sameTime }),
          comment(C2, P1, null, 10, { created_at: sameTime }),
        ],
      }),
    );
    expect(result.comments?.map((row) => row.comment_id)).toEqual([C2, C1]);
  });

  it("filters by reference category while keeping whole-scope totals and breakdowns of the filtered scope", () => {
    const result = deriveWorkspaceCommentBoard(seeds(), { reference: "asset" });
    expect(result.total).toBe(2);
    expect(result.comments?.map((row) => row.comment_id)).toEqual([C3, C1]);
    expect(result.by_reference).toEqual([
      { reference: "asset", count: 2 },
      { reference: "project", count: 0 },
    ]);
    expect(result.comments?.every((row) => row.reference === "asset")).toBe(true);
  });

  it("scopes to a project and joins the authoritative project display name", () => {
    const result = deriveWorkspaceCommentBoard(seeds(), { projectId: P1 });
    expect(result.total).toBe(3);
    expect(result.comments?.map((row) => row.comment_id)).toEqual([C4, C2, C1]);
    expect(result.comments?.every((row) => row.project_id === P1)).toBe(true);
    expect(result.comments?.[0]?.project_name).toBe("Film");
  });

  it("uses a stable fallback name for an orphan comment's missing project", () => {
    const result = deriveWorkspaceCommentBoard(seeds(), { projectId: UNKNOWN_PROJECT });
    expect(result.total).toBe(1);
    expect(result.comments?.[0]?.project_name).toBe("Unknown project");
  });

  it("bounds only the page by limit; total and breakdown still describe the whole filtered scope", () => {
    const result = deriveWorkspaceCommentBoard(seeds(), { limit: 2 });
    expect(result.total).toBe(5);
    expect(result.comments).toHaveLength(2);
    expect(result.comments?.map((row) => row.comment_id)).toEqual([C5, C4]);
    expect(result.by_reference).toEqual([
      { reference: "asset", count: 2 },
      { reference: "project", count: 3 },
    ]);
  });

  it("composes each row from the canonical single-comment overview so the two cannot drift", () => {
    const result = deriveWorkspaceCommentBoard(boardSeeds);
    for (const row of result.comments ?? []) {
      const overview = deriveCommentOverview(row.comment_id, boardSeeds, { recentLimit: 0 });
      expect(row).toEqual({
        comment_id: overview.comment_id,
        project_id: overview.project_id,
        project_name: overview.project_name,
        asset_id: overview.asset_id,
        author_id: overview.author_id,
        body: overview.body,
        created_at: overview.created_at,
        reference: overview.reference,
        counts: overview.counts,
      });
    }
  });

  it("yields a zero-filled board with an empty page for empty stores", () => {
    const result = deriveWorkspaceCommentBoard(seeds({ comments: [], projects: [] }));
    expect(result).toEqual({
      comments: [],
      total: 0,
      by_reference: COMMENT_REFERENCES.map((reference) => ({ reference, count: 0 })),
      generated_at: NOW,
    });
  });

  it("uses the canonical 20-item default page bound", () => {
    expect(DEFAULT_WORKSPACE_COMMENT_BOARD_LIMIT).toBe(20);
    const many = Array.from({ length: 25 }, (_, index) =>
      comment(
        `0b5c1e2a-6200-4000-8000-${String(index + 1).padStart(12, "0")}`,
        P1,
        null,
        100 - index,
      ),
    );
    const result = deriveWorkspaceCommentBoard(seeds({ comments: many }));
    expect(result.total).toBe(25);
    expect(result.comments).toHaveLength(20);
  });
});

describe("validateWorkspaceCommentBoardArgs", () => {
  it("accepts well-formed filters and the default options", () => {
    expect(() => validateWorkspaceCommentBoardArgs()).not.toThrow();
    expect(() =>
      validateWorkspaceCommentBoardArgs({ reference: "asset", projectId: P1, limit: 100 }),
    ).not.toThrow();
  });

  it.each([
    [{ reference: "narrator" as "asset" }, "reference"],
    [{ projectId: "not-a-uuid" }, "project_id"],
    [{ limit: 0 }, "limit"],
    [{ limit: 101 }, "limit"],
    [{ limit: 1.5 }, "limit"],
  ])("rejects %j with the shared 422 envelope naming the offending field", (bad, field) => {
    try {
      validateWorkspaceCommentBoardArgs(bad);
      throw new Error("expected validation to throw");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ApiError);
      const error = cause as ApiError;
      expect(error.status).toBe(422);
      expect(error.code).toBe("validation_error");
      expect(error.details).toEqual([{ field, message: expect.any(String) }]);
    }
  });
});

describe("workspaceCommentBoardQueryParams", () => {
  it("maps board options to the authoritative query-string names", () => {
    expect(workspaceCommentBoardQueryParams()).toEqual({
      reference: undefined,
      project_id: undefined,
      limit: undefined,
    });
    expect(workspaceCommentBoardQueryParams({ reference: "project", projectId: P1, limit: 5 })).toEqual(
      { reference: "project", project_id: P1, limit: 5 },
    );
  });
});
