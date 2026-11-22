import { describe, expect, it } from "vitest";

import { deriveCommentFeed } from "./commentFeed";
import { deriveCommentStats } from "./commentStats";
import {
  DEFAULT_COMMENT_OVERVIEW_RECENT_LIMIT,
  commentDomainOverviewQueryParams,
  deriveCommentDomainOverview,
  validateCommentDomainOverviewArgs,
} from "./commentDomainOverview";
import type { Comment, Project } from "./types";

const NOW = "2026-03-18T10:30:00.000Z";
const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const UNKNOWN = "0b5c1e2a-1000-4000-8000-0000000000ff";
const AUTHOR_A = "0b5c1e2a-0000-4000-8000-0000000000aa";
const AUTHOR_B = "0b5c1e2a-0000-4000-8000-0000000000bb";
const ASSET = "0b5c1e2a-2000-4000-8000-000000000001";

const PROJECTS: readonly Project[] = [
  { id: P1, name: "Moonshot", org_id: "org", created_by: AUTHOR_A, created_at: NOW, updated_at: NOW },
  { id: P2, name: "Brand Film", org_id: "org", created_by: AUTHOR_A, created_at: NOW, updated_at: NOW },
];

function comment(
  id: string,
  projectId: string,
  authorId: string,
  createdAt: string,
  assetId: string | null = null,
): Comment {
  return { id, project_id: projectId, asset_id: assetId, author_id: authorId, body: `body-${id}`, created_at: createdAt };
}

const COMMENTS: readonly Comment[] = [
  comment("0b5c1e2a-3000-4000-8000-000000000001", P1, AUTHOR_A, "2026-03-18T08:00:00.000Z", ASSET),
  comment("0b5c1e2a-3000-4000-8000-000000000002", P1, AUTHOR_A, "2026-03-18T09:00:00.000Z"),
  comment("0b5c1e2a-3000-4000-8000-000000000003", P2, AUTHOR_B, "2026-03-18T07:00:00.000Z", ASSET),
  comment("0b5c1e2a-3000-4000-8000-000000000004", P2, AUTHOR_B, "2026-03-18T07:00:00.000Z"),
];

describe("deriveCommentDomainOverview", () => {
  it("returns a zero-filled snapshot when there are no comments", () => {
    expect(deriveCommentDomainOverview([], PROJECTS, NOW)).toEqual({
      counts: { total_comments: 0, total_authors: 0, total_projects: 0 },
      by_reference: [
        { reference: "asset", count: 0 },
        { reference: "project", count: 0 },
      ],
      by_project: [],
      by_author: [],
      recent_comments: [],
      newest_comment_at: null,
      generated_at: NOW,
    });
  });

  it("reuses the stats and feed projections so the views cannot drift", () => {
    const overview = deriveCommentDomainOverview(COMMENTS, PROJECTS, NOW);
    const stats = deriveCommentStats(COMMENTS, NOW);
    const feed = deriveCommentFeed(COMMENTS, PROJECTS, NOW, {
      limit: DEFAULT_COMMENT_OVERVIEW_RECENT_LIMIT,
    });

    expect(overview.counts).toEqual({
      total_comments: stats.total_comments,
      total_authors: stats.total_authors,
      total_projects: stats.total_projects,
    });
    expect(overview.counts).toEqual({ total_comments: 4, total_authors: 2, total_projects: 2 });
    expect(overview.by_reference).toEqual(stats.by_reference);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.by_author).toEqual(stats.by_author);
    expect(overview.recent_comments).toEqual(feed.items);
    expect(overview.newest_comment_at).toBe(stats.newest_comment_at);
    expect(overview.newest_comment_at).toBe("2026-03-18T09:00:00.000Z");
    expect(overview.generated_at).toBe(NOW);
    // Newest-first with the (created_at, comment_id) tie-break.
    expect(overview.recent_comments?.map((item) => item.comment_id)).toEqual([
      "0b5c1e2a-3000-4000-8000-000000000002",
      "0b5c1e2a-3000-4000-8000-000000000001",
      "0b5c1e2a-3000-4000-8000-000000000004",
      "0b5c1e2a-3000-4000-8000-000000000003",
    ]);
  });

  it("bounds only the recent page while counts, breakdowns and recency stay whole-scope", () => {
    const whole = deriveCommentDomainOverview(COMMENTS, PROJECTS, NOW);
    const limited = deriveCommentDomainOverview(COMMENTS, PROJECTS, NOW, { recentLimit: 1 });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_reference).toEqual(whole.by_reference);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.by_author).toEqual(whole.by_author);
    expect(limited.newest_comment_at).toBe(whole.newest_comment_at);
    expect(limited.recent_comments).toEqual(whole.recent_comments?.slice(0, 1));
  });

  it("scopes counts, breakdowns and recent comments to one project", () => {
    const overview = deriveCommentDomainOverview(COMMENTS, PROJECTS, NOW, { projectId: P2 });

    expect(overview.counts).toEqual({ total_comments: 2, total_authors: 1, total_projects: 1 });
    expect(overview.recent_comments?.every((item) => item.project_id === P2)).toBe(true);
    expect(overview.newest_comment_at).toBe("2026-03-18T07:00:00.000Z");

    // An unknown scope yields a zero-filled snapshot, never an error. Fetch-layer
    // validation is what turns an unknown project into a normalized 404.
    const empty = deriveCommentDomainOverview(COMMENTS, PROJECTS, NOW, { projectId: UNKNOWN });
    expect(empty.counts).toEqual({ total_comments: 0, total_authors: 0, total_projects: 0 });
    expect(empty.by_project).toEqual([]);
    expect(empty.by_author).toEqual([]);
    expect(empty.recent_comments).toEqual([]);
    expect(empty.newest_comment_at).toBeNull();
  });
});

describe("validateCommentDomainOverviewArgs", () => {
  it("accepts absent options and valid scopes", () => {
    expect(() => validateCommentDomainOverviewArgs()).not.toThrow();
    expect(() =>
      validateCommentDomainOverviewArgs({ projectId: P1, recentLimit: 50 }),
    ).not.toThrow();
  });

  it("rejects a malformed project id with the shared 422 envelope", () => {
    try {
      validateCommentDomainOverviewArgs({ projectId: "not-a-uuid" });
      throw new Error("expected validation to throw");
    } catch (error) {
      expect(error).toMatchObject({
        status: 422,
        code: "validation_error",
        details: [{ field: "project_id" }],
      });
    }
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range recent limit (%s)", (recentLimit) => {
    expect(() => validateCommentDomainOverviewArgs({ recentLimit })).toThrowError();
  });
});

describe("commentDomainOverviewQueryParams", () => {
  it("returns undefined params when unscoped", () => {
    expect(commentDomainOverviewQueryParams()).toEqual({
      project_id: undefined,
      recent_limit: undefined,
    });
  });

  it("forwards the project scope and page bound", () => {
    expect(commentDomainOverviewQueryParams({ projectId: P1, recentLimit: 2 })).toEqual({
      project_id: P1,
      recent_limit: 2,
    });
  });
});
